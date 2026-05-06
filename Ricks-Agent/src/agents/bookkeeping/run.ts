import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, BookkeepingAgentOutputPayload } from "../../types/agent-run.js"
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

  const userMessage = buildBookkeepingUserMessage(input, snapshot, transactionContext)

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
    parsed = BookkeepingClassificationOutputSchema.parse(json)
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
    summary: parsed.summary,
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
  transactionContext: string
): string {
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
    "",
    redactSensitiveText(transactionContext),
    "",
    "## Instructions",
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
