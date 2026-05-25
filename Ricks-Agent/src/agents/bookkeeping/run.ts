import type { SupabaseClient } from "@supabase/supabase-js"
import type {
  AgentRunInputPayload,
  BookkeepingAgentOutputPayload,
  BookkeepingMode,
} from "../../types/agent-run.js"
import type { Env } from "../../config/env.js"
import { getIntakeSnapshot } from "../../tools/intake-snapshot.js"
import { BOOKKEEPING_AGENT_SYSTEM_PROMPT } from "../../agent/system-prompt-bookkeeping.js"
import { BookkeepingClassificationOutputSchema } from "../../schemas/bookkeeping-output.js"
import { buildBookkeepingExport } from "../../export/build-bookkeeping-export.js"
import { callLlm } from "../../agent/llm-client.js"
import { logAgentEvent } from "../../agent/audit-logger.js"
import { validateBookkeepingBatch } from "../../validation/bookkeeping-validator.js"
import { redactSensitiveText } from "../../security/redact.js"

/**
 * Bookkeeping Agent run handler.
 * - Loads the normalized transactions from the import batch.
 * - Calls the LLM to classify, confidence-score, and flag exceptions.
 * - Validates the structured output against the zod schema.
 * - Writes export artifacts to Supabase.
 * - Never finalizes without human review.
 */
export async function runBookkeepingAgentRun(
  supabase: SupabaseClient,
  env: Env,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  input: AgentRunInputPayload
): Promise<BookkeepingAgentOutputPayload> {
  await logAgentEvent(supabase, runId, "bookkeeping_run_started", { clientId })
  const mode: BookkeepingMode =
    input.bookkeeping_mode === "quickbooks_partner" ? "quickbooks_partner" : "full_agent"

  const snapshot = await getIntakeSnapshot(supabase, clientId, taxReturnId)

  // Load transactions from import batch if provided
  let transactionContext = ""
  const importBatchId = input.import_batch_id ?? null
  if (importBatchId) {
    const { data: txRows } = await supabase
      .from("normalized_transactions")
      .select("row_index, posted_on, description, amount, raw")
      .eq("import_batch_id", importBatchId)
      .order("row_index", { ascending: true })
    if (txRows && txRows.length > 0) {
      const typedRows = txRows as { row_index: number; posted_on: string | null; description: string | null; amount: number | null }[]

      // ── INPUT GATE ───────────────────────────────────────────────────────
      // Throws SkewedInputError or FraudDetectedError if checks fail.
      // Both propagate to processAgentRun which handles status + alerts.
      await logAgentEvent(supabase, runId, "bookkeeping_input_gate_started", { rowCount: typedRows.length })
      validateBookkeepingBatch(typedRows)
      await logAgentEvent(supabase, runId, "bookkeeping_input_gate_passed", { rowCount: typedRows.length })
      // ─────────────────────────────────────────────────────────────────────

      const lines = typedRows.map(
        (t) => `Row ${t.row_index}: ${t.posted_on ?? "unknown date"} | ${t.description ?? "no desc"} | $${t.amount ?? 0}`
      )
      transactionContext = `## Transactions to Classify (${txRows.length} rows)\n${lines.join("\n")}`
    }
  }

  if (!transactionContext) {
    transactionContext = `## Transactions\n_No import batch provided. Generating a review summary from available document context._`
  }

  const userMessage = buildBookkeepingUserMessage(input, snapshot, transactionContext, mode)

  await logAgentEvent(supabase, runId, "bookkeeping_llm_call_started", { importBatchId })

  const rawLlmOutput = await callLlm(env, {
    systemPrompt: BOOKKEEPING_AGENT_SYSTEM_PROMPT,
    userMessage,
    expectJson: true,
  })

  await logAgentEvent(supabase, runId, "bookkeeping_llm_call_completed", { chars: rawLlmOutput.length })

  // Parse and validate structured output
  let parsed
  try {
    const json = extractJson(rawLlmOutput)
    parsed = BookkeepingClassificationOutputSchema.parse(normalizeBookkeepingOutput(json))
  } catch (err) {
    await logAgentEvent(supabase, runId, "bookkeeping_parse_error", { error: String(err) })
    throw new Error(`Bookkeeping agent output failed schema validation: ${String(err)}`)
  }

  // Write classification results to DB
  if (importBatchId && parsed.classified_transactions.length > 0) {
    const classificationRows = parsed.classified_transactions.map((tx) => {
      const txRow = { import_batch_id: importBatchId, row_index: tx.row_index }
      return {
        ...txRow,
        agent_kind: "bookkeeping" as const,
        suggested_category: tx.suggested_category,
        confidence: tx.confidence,
        rationale: tx.rationale,
        risk_level: tx.risk_level,
        evidence_status: tx.evidence_status,
        reviewer_status: "pending" as const,
      }
    })
    // Upsert by join to normalized_transactions (best effort — ignore error if batch not present)
    for (const cr of classificationRows) {
      const { data: txData } = await supabase
        .from("normalized_transactions")
        .select("id")
        .eq("import_batch_id", importBatchId)
        .eq("row_index", cr.row_index)
        .maybeSingle()
      if (txData) {
        await supabase.from("classification_results").insert({
          normalized_transaction_id: (txData as { id: string }).id,
          agent_kind: cr.agent_kind,
          suggested_category: cr.suggested_category,
          confidence: cr.confidence,
          rationale: cr.rationale,
          risk_level: cr.risk_level,
          evidence_status: cr.evidence_status,
          reviewer_status: cr.reviewer_status,
        })
      }
    }
  }

  // Build and store export artifacts
  const exportIds = await buildBookkeepingExport(supabase, {
    clientId,
    agentRunId: runId,
    agentOutput: parsed,
  })

  await logAgentEvent(supabase, runId, "bookkeeping_exports_created", { exportIds })

  const output: BookkeepingAgentOutputPayload = {
    agentKind: "bookkeeping",
    operating_mode: mode,
    summary: parsed.summary,
    budget_summary: parsed.budget_summary,
    intake_snapshot: {
      documentCount: snapshot.documentCount,
      linkedReturnStatus: snapshot.linkedReturnStatus,
      linkedTaxYear: snapshot.linkedTaxYear,
      importBatchId,
    },
    recommended_next_steps: parsed.recommended_next_steps,
    draft_client_message: parsed.draft_client_message,
    classified_count: parsed.classified_count,
    flagged_count: parsed.flagged_count,
    low_confidence_count: parsed.low_confidence_count,
    export_artifact_ids: exportIds,
  }

  return output
}

function buildBookkeepingUserMessage(
  input: AgentRunInputPayload,
  snapshot: { documentCount: number; linkedReturnStatus: string | null; linkedTaxYear: number | null },
  transactionContext: string,
  mode: BookkeepingMode
): string {
  const modeGuidance =
    mode === "quickbooks_partner"
      ? "Client has QuickBooks. Optimize for compatibility with existing chart of accounts, minimal rework, and clear reviewer handoff for posting/sync."
      : "Client does not have QuickBooks. Optimize for full-agent setup, durable categorization defaults, and migration-ready outputs."
  return [
    `## Task Goal\n${redactSensitiveText(input.taskGoal)}`,
    input.constraints ? `## Constraints\n${redactSensitiveText(input.constraints)}` : null,
    input.notes ? `## Internal Notes\n${redactSensitiveText(input.notes)}` : null,
    `## Client Context`,
    `- Documents on file: ${snapshot.documentCount}`,
    snapshot.linkedReturnStatus ? `- Linked return status: ${snapshot.linkedReturnStatus}` : null,
    snapshot.linkedTaxYear ? `- Linked tax year: ${snapshot.linkedTaxYear}` : null,
    input.latest_intake_snapshot?.staff_summary
      ? `- Intake summary: ${redactSensitiveText(input.latest_intake_snapshot.staff_summary)}`
      : null,
    input.primary_state ? `- Primary filing state: ${redactSensitiveText(input.primary_state)}` : null,
    input.filing_states?.length
      ? `- Filing states: ${input.filing_states.map((s) => redactSensitiveText(s)).join(", ")}`
      : null,
    typeof input.multi_state_filer === "boolean"
      ? `- Multi-state filer: ${input.multi_state_filer ? "yes" : "no"}`
      : null,
    typeof input.moved_this_year === "boolean"
      ? `- Moved states this year: ${input.moved_this_year ? "yes" : "no"}`
      : null,
    `- Operating mode: ${mode}`,
    "",
    redactSensitiveText(transactionContext),
    "",
    "## Instructions",
    modeGuidance,
    "Support prior-year cleanup runs when taxYear context points to historical years (for example 2023).",
    "When data allows, include budget_summary with monthly target, projected spend/net, variance, and practical recommendations.",
    "Set operating_mode in the output JSON to the same value.",
    "Classify all transactions. Return valid JSON matching the BookkeepingClassificationOutput schema.",
    "Do not include any text before or after the JSON object.",
  ]
    .filter(Boolean)
    .join("\n")
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim()
  const start = trimmed.indexOf("{")
  const end = trimmed.lastIndexOf("}")
  if (start === -1 || end === -1) throw new Error("No JSON object found in LLM response")
  return JSON.parse(trimmed.slice(start, end + 1))
}

function normalizeBookkeepingOutput(raw: unknown): Record<string, unknown> {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const asArray = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? (v as Record<string, unknown>[]) : [])
  const strArray = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      : []
  const toNum = (v: unknown, fallback = 0): number =>
    typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && Number.isFinite(Number(v)) ? Number(v) : fallback

  const txSource = asArray(src.classified_transactions ?? src.transactions ?? src.classifications)
  const classified = txSource.map((t, idx) => {
    const riskRaw = typeof t.risk_level === "string" ? t.risk_level.toLowerCase() : ""
    const risk = riskRaw === "low" || riskRaw === "medium" || riskRaw === "high" ? riskRaw : "medium"
    const evRaw = typeof t.evidence_status === "string" ? t.evidence_status.toLowerCase() : ""
    const evidence =
      evRaw === "supported" || evRaw === "missing" || evRaw === "needs_review"
        ? evRaw
        : toNum(t.confidence, 0.6) < 0.75
        ? "needs_review"
        : "supported"
    const conf = Math.max(0, Math.min(1, toNum(t.confidence, 0.6)))
    return {
      row_index: toNum(t.row_index ?? t.row ?? idx + 1, idx + 1),
      posted_on:
        (typeof t.posted_on === "string" && t.posted_on) ||
        (typeof t.date === "string" && t.date) ||
        null,
      description:
        (typeof t.description === "string" && t.description) ||
        (typeof t.memo === "string" && t.memo) ||
        null,
      amount:
        typeof t.amount === "number"
          ? t.amount
          : typeof t.amount === "string" && Number.isFinite(Number(t.amount))
          ? Number(t.amount)
          : null,
      suggested_category:
        (typeof t.suggested_category === "string" && t.suggested_category) ||
        (typeof t.category === "string" && t.category) ||
        "Uncategorized",
      confidence: conf,
      rationale:
        (typeof t.rationale === "string" && t.rationale) ||
        (typeof t.reason === "string" && t.reason) ||
        "Classification rationale not provided by model.",
      risk_level: risk,
      evidence_status: evidence,
      is_duplicate_candidate: Boolean(t.is_duplicate_candidate),
      client_question:
        typeof t.client_question === "string" && t.client_question.trim().length > 0
          ? t.client_question
          : undefined,
    }
  })

  const rawFlags = asArray(src.flagged_items)
  const flagged =
    rawFlags.length > 0
      ? rawFlags.map((f) => ({
          row_index: toNum(f.row_index ?? f.row ?? 0, 0),
          reason:
            (typeof f.reason === "string" && f.reason) ||
            "Needs reviewer validation.",
          suggested_action:
            (typeof f.suggested_action === "string" && f.suggested_action) ||
            "Confirm category and evidence.",
        }))
      : classified
          .filter((t) => t.confidence < 0.75 || t.evidence_status === "needs_review")
          .map((t) => ({
            row_index: t.row_index,
            reason: "Low confidence or insufficient evidence.",
            suggested_action: "Review and confirm the final category.",
          }))

  const dupRaw = asArray(src.duplicate_candidates)
  const duplicates = dupRaw.map((d) => ({
    row_indices: Array.isArray(d.row_indices) ? d.row_indices.map((x) => toNum(x, 0)).filter((x) => x > 0) : [],
    reason: (typeof d.reason === "string" && d.reason) || "Possible duplicate pattern detected.",
  }))

  const summary =
    (typeof src.summary === "string" && src.summary) ||
    "Bookkeeping classification draft generated for human review."

  const nextSteps = strArray(src.recommended_next_steps)
  const budgetRaw =
    src.budget_summary && typeof src.budget_summary === "object"
      ? (src.budget_summary as Record<string, unknown>)
      : null
  const budgetSummary = budgetRaw
    ? {
        monthly_target_revenue:
          typeof budgetRaw.monthly_target_revenue === "number" && Number.isFinite(budgetRaw.monthly_target_revenue)
            ? budgetRaw.monthly_target_revenue
            : null,
        projected_monthly_spend:
          typeof budgetRaw.projected_monthly_spend === "number" && Number.isFinite(budgetRaw.projected_monthly_spend)
            ? budgetRaw.projected_monthly_spend
            : null,
        projected_monthly_net:
          typeof budgetRaw.projected_monthly_net === "number" && Number.isFinite(budgetRaw.projected_monthly_net)
            ? budgetRaw.projected_monthly_net
            : null,
        variance_to_target:
          typeof budgetRaw.variance_to_target === "number" && Number.isFinite(budgetRaw.variance_to_target)
            ? budgetRaw.variance_to_target
            : null,
        recommendations: strArray(budgetRaw.recommendations),
      }
    : undefined

  return {
    agentKind: "bookkeeping",
    operating_mode:
      src.operating_mode === "quickbooks_partner" || src.operating_mode === "full_agent"
        ? src.operating_mode
        : "full_agent",
    classified_transactions: classified,
    flagged_items: flagged,
    duplicate_candidates: duplicates,
    classified_count: toNum(src.classified_count, classified.length),
    flagged_count: toNum(src.flagged_count, flagged.length),
    low_confidence_count: toNum(
      src.low_confidence_count,
      classified.filter((t) => t.confidence < 0.75).length
    ),
    summary,
    budget_summary: budgetSummary,
    recommended_next_steps: nextSteps,
    export_ready: typeof src.export_ready === "boolean" ? src.export_ready : flagged.length === 0,
    draft_client_message:
      typeof src.draft_client_message === "string" ? src.draft_client_message : undefined,
  }
}
