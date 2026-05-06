import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, TaxAgentOutputPayload } from "../../types/agent-run.js"
import type { Env } from "../../config/env.js"
import { getIntakeSnapshot } from "../../tools/intake-snapshot.js"
import { listOrganizerAnswers } from "../../tools/organizer-answers.js"
import { TAX_AGENT_SYSTEM_PROMPT } from "../../agent/system-prompt-tax.js"
import { TaxAgentOutputSchema } from "../../schemas/tax-output.js"
import { buildTaxExport } from "../../export/build-tax-export.js"
import { callLlm } from "../../agent/llm-client.js"
import { logAgentEvent } from "../../agent/audit-logger.js"
import { validateTaxInput } from "../../validation/tax-validator.js"
import { redactSensitiveText } from "../../security/redact.js"

/**
 * Tax Agent run handler.
 * - Loads documents, organizer answers, and imported transactions.
 * - Calls the LLM to classify, deduction-optimize, build Drake packet + audit binder.
 * - Validates structured output.
 * - Writes export artifacts to Supabase.
 * - NEVER finalizes a tax position — all outputs require reviewer approval.
 */
export async function runTaxAgentRun(
  supabase: SupabaseClient,
  env: Env,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  input: AgentRunInputPayload
): Promise<TaxAgentOutputPayload> {
  await logAgentEvent(supabase, runId, "tax_run_started", { clientId, taxReturnId })

  const taxYear = typeof input.taxYear === "number" ? input.taxYear : null
  const entityType = typeof input.serviceType === "string" ? input.serviceType : null

  const [snapshot, organizerAnswers] = await Promise.all([
    getIntakeSnapshot(supabase, clientId, taxReturnId),
    taxYear ? listOrganizerAnswers(supabase, clientId, taxYear) : Promise.resolve([]),
  ])

  // Load documents index
  const { data: docRows } = await supabase
    .from("documents")
    .select("file_name, mime_type, scan_status, created_at")
    .eq("client_id", clientId)
  const docs = (docRows ?? []) as { file_name: string; mime_type: string; scan_status: string }[]

  // Load import batch transactions if provided
  type TaxTxRow = { row_index: number; posted_on: string | null; description: string | null; amount: number | null }
  let transactionContext = ""
  let loadedTxRows: TaxTxRow[] = []
  const importBatchId = input.import_batch_id ?? null
  if (importBatchId) {
    const { data: txData } = await supabase
      .from("normalized_transactions")
      .select("row_index, posted_on, description, amount")
      .eq("import_batch_id", importBatchId)
      .order("row_index", { ascending: true })
    if (txData && txData.length > 0) {
      loadedTxRows = txData as TaxTxRow[]
      const lines = loadedTxRows.map(
        (t) => `Row ${t.row_index}: ${t.posted_on ?? "?"} | ${t.description ?? "no desc"} | $${t.amount ?? 0}`
      )
      transactionContext = `## Imported Transactions (${loadedTxRows.length} rows)\n${lines.join("\n")}`
    }
  }

  // ── INPUT GATE ─────────────────────────────────────────────────────────────
  // All data is loaded. Run the gate before any LLM call.
  // Throws SkewedInputError or FraudDetectedError — both propagate to
  // processAgentRun which sets status and fires alerts.
  await logAgentEvent(supabase, runId, "tax_input_gate_started", {
    txRowCount: loadedTxRows.length,
    docCount: docs.length,
    organizerAnswerCount: organizerAnswers.length,
  })
  validateTaxInput({ txRows: loadedTxRows, docs, organizerAnswers, input })
  await logAgentEvent(supabase, runId, "tax_input_gate_passed", { txRowCount: loadedTxRows.length })
  // ───────────────────────────────────────────────────────────────────────────

  const userMessage = buildTaxUserMessage({
    input,
    snapshot,
    docs,
    organizerAnswers,
    transactionContext,
    taxYear,
    entityType,
  })

  await logAgentEvent(supabase, runId, "tax_llm_call_started", { importBatchId, taxYear, entityType })

  const rawLlmOutput = await callLlm(env, {
    systemPrompt: TAX_AGENT_SYSTEM_PROMPT,
    userMessage,
    expectJson: true,
  })

  await logAgentEvent(supabase, runId, "tax_llm_call_completed", { chars: rawLlmOutput.length })

  let parsed
  try {
    const json = extractJson(rawLlmOutput)
    parsed = TaxAgentOutputSchema.parse(json)
  } catch (err) {
    await logAgentEvent(supabase, runId, "tax_parse_error", { error: String(err) })
    throw new Error(`Tax agent output failed schema validation: ${String(err)}`)
  }

  // Build and store export artifacts (Drake packet, deduction CSV, audit binder)
  const exportIds = await buildTaxExport(supabase, {
    clientId,
    agentRunId: runId,
    taxYear,
    entityType,
    agentOutput: parsed,
  })

  await logAgentEvent(supabase, runId, "tax_exports_created", { exportIds })

  const output: TaxAgentOutputPayload = {
    agentKind: "tax",
    summary: parsed.summary,
    intake_snapshot: {
      documentCount: snapshot.documentCount,
      linkedReturnStatus: snapshot.linkedReturnStatus,
      linkedTaxYear: snapshot.linkedTaxYear,
      importBatchId,
    },
    recommended_next_steps: parsed.recommended_next_steps,
    draft_client_message: parsed.draft_client_message,
    deduction_matrix: parsed.deduction_matrix.map((d) => ({
      name: d.name,
      category: d.tax_category,
      amount: d.amount,
      evidence_status: d.evidence_status,
      risk_level: d.risk_level,
      rationale: d.rationale,
      client_question: d.client_question ?? undefined,
      reviewer_note: d.reviewer_note ?? undefined,
      recommended_action: d.recommended_action,
      evidence_score: d.evidence_score,
      business_purpose_score: d.business_purpose_score,
      tax_category_fit_score: d.tax_category_fit_score,
      substantiation_score: d.substantiation_score,
      routine_risk_score: d.routine_risk_score,
      defense_total: d.defense_total,
      requires_senior_review: d.requires_senior_review,
    })),
    missing_items: parsed.missing_items,
    export_artifact_ids: exportIds,
  }

  return output
}

function buildTaxUserMessage(opts: {
  input: AgentRunInputPayload
  snapshot: { documentCount: number; linkedReturnStatus: string | null; linkedTaxYear: number | null }
  docs: { file_name: string; mime_type: string; scan_status: string }[]
  organizerAnswers: { question_key: string; answer: string }[]
  transactionContext: string
  taxYear: number | null
  entityType: string | null
}): string {
  const { input, snapshot, docs, organizerAnswers, transactionContext, taxYear, entityType } = opts
  const docList = docs.length
    ? docs
        .map((d) => `- ${redactSensitiveText(d.file_name)} (${d.mime_type}, scan: ${d.scan_status})`)
        .join("\n")
    : "_No documents on file._"

  const answersText = organizerAnswers.length
    ? organizerAnswers
        .map((a) => `- ${redactSensitiveText(a.question_key)}: ${redactSensitiveText(a.answer)}`)
        .join("\n")
    : "_No organizer answers on file._"

  const txBlock = transactionContext ? redactSensitiveText(transactionContext) : transactionContext

  return [
    `## Task Goal\n${redactSensitiveText(input.taskGoal)}`,
    input.constraints ? `## Constraints\n${redactSensitiveText(input.constraints)}` : null,
    input.notes ? `## Internal Notes\n${redactSensitiveText(input.notes)}` : null,
    `## Client Context`,
    `- Tax year: ${taxYear ?? "unknown"}`,
    `- Entity / service type: ${entityType ?? "unknown"}`,
    `- Documents on file: ${snapshot.documentCount}`,
    snapshot.linkedReturnStatus ? `- Return status: ${snapshot.linkedReturnStatus}` : null,
    input.latest_intake_snapshot?.staff_summary
      ? `- Intake summary: ${redactSensitiveText(input.latest_intake_snapshot.staff_summary)}`
      : null,
    "",
    `## Documents on File\n${docList}`,
    "",
    `## Organizer Answers\n${answersText}`,
    "",
    txBlock || "## Transactions\n_No import batch provided._",
    "",
    "## Instructions",
    "Analyze all available data and return valid JSON matching the TaxAgentOutput schema.",
    "Do not include any text before or after the JSON object.",
    "All deductions must be classified. Do not mark a deduction Supported unless evidence exists.",
    "Reviewer approval is required before any item is finalized or filed.",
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
