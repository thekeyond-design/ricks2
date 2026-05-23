import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, TaxAdvisoryAgentOutputPayload } from "../../types/agent-run.js"
import type { Env } from "../../config/env.js"
import { TAX_ADVISORY_AGENT_SYSTEM_PROMPT } from "../../agent/system-prompt-tax-advisory.js"
import { TaxAdvisoryOutputSchema } from "../../schemas/tax-advisory-output.js"
import { buildTaxAdvisoryExport } from "../../export/build-tax-advisory-export.js"
import { callLlm } from "../../agent/llm-client.js"
import { logAgentEvent } from "../../agent/audit-logger.js"
import { getIntakeSnapshot } from "../../tools/intake-snapshot.js"
import { listOrganizerAnswers } from "../../tools/organizer-answers.js"
import { redactSensitiveText } from "../../security/redact.js"

/**
 * Tax Advisory Agent run handler.
 * Builds advisor-ready recommendations and routing flags (insurance/estate/etc).
 * Output remains draft-only until approved by a human reviewer.
 */
export async function runTaxAdvisoryAgentRun(
  supabase: SupabaseClient,
  env: Env,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  input: AgentRunInputPayload
): Promise<TaxAdvisoryAgentOutputPayload> {
  await logAgentEvent(supabase, runId, "advisory_run_started", { clientId, taxReturnId })

  const taxYear = typeof input.taxYear === "number" ? input.taxYear : null
  const entityType = typeof input.serviceType === "string" ? input.serviceType : null

  const [snapshot, organizerAnswers, docs, latestBookkeepingRun, latestTaxRun] = await Promise.all([
    getIntakeSnapshot(supabase, clientId, taxReturnId),
    taxYear ? listOrganizerAnswers(supabase, clientId, taxYear) : Promise.resolve([]),
    supabase
      .from("documents")
      .select("file_name, mime_type, scan_status")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    supabase
      .from("agent_runs")
      .select("id, status, output_payload, created_at")
      .eq("client_id", clientId)
      .eq("agent_kind", "bookkeeping")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("agent_runs")
      .select("id, status, output_payload, created_at")
      .eq("client_id", clientId)
      .eq("agent_kind", "tax")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  const docsList = (docs.data ?? []) as { file_name: string; mime_type: string; scan_status: string }[]
  const bookkeepingOutput =
    (latestBookkeepingRun.data as { output_payload?: Record<string, unknown> | null } | null)?.output_payload ?? null
  const taxOutput = (latestTaxRun.data as { output_payload?: Record<string, unknown> | null } | null)?.output_payload ?? null

  const userMessage = buildAdvisoryUserMessage({
    input,
    snapshot,
    docs: docsList,
    organizerAnswers,
    taxYear,
    entityType,
    bookkeepingOutput,
    taxOutput,
  })

  await logAgentEvent(supabase, runId, "advisory_llm_call_started", {
    taxYear,
    entityType,
    docCount: docsList.length,
  })

  const rawLlmOutput = await callLlm(env, {
    systemPrompt: TAX_ADVISORY_AGENT_SYSTEM_PROMPT,
    userMessage,
    expectJson: true,
  })

  await logAgentEvent(supabase, runId, "advisory_llm_call_completed", { chars: rawLlmOutput.length })

  let parsed
  try {
    const json = extractJson(rawLlmOutput)
    parsed = TaxAdvisoryOutputSchema.parse(json)
  } catch (err) {
    await logAgentEvent(supabase, runId, "advisory_parse_error", { error: String(err) })
    throw new Error(`Tax advisory output failed schema validation: ${String(err)}`)
  }

  const exportIds = await buildTaxAdvisoryExport(supabase, {
    clientId,
    agentRunId: runId,
    taxYear,
    entityType,
    agentOutput: parsed,
  })
  await logAgentEvent(supabase, runId, "advisory_exports_created", { exportIds })

  const output: TaxAdvisoryAgentOutputPayload = {
    agentKind: "advisory",
    summary: parsed.summary,
    advisory_category: parsed.advisory_category,
    intake_snapshot: {
      documentCount: snapshot.documentCount,
      linkedReturnStatus: snapshot.linkedReturnStatus,
      linkedTaxYear: snapshot.linkedTaxYear,
      importBatchId: input.import_batch_id ?? null,
    },
    potential_savings_areas: parsed.potential_savings_areas,
    risk_flags: parsed.risk_flags,
    missing_items: parsed.missing_items,
    recommended_next_steps: parsed.recommended_next_steps,
    draft_client_message: parsed.draft_client_message,
    confidence_score: parsed.confidence_score,
    assumptions: parsed.assumptions,
    advisor_notes: parsed.advisor_notes,
    insurance_review_needed: parsed.insurance_review_needed,
    estate_planning_review_needed: parsed.estate_planning_review_needed,
    retirement_strategy_needed: parsed.retirement_strategy_needed,
    entity_review_needed: parsed.entity_review_needed,
    human_review_required: parsed.human_review_required,
    export_artifact_ids: exportIds,
  }
  return output
}

function buildAdvisoryUserMessage(opts: {
  input: AgentRunInputPayload
  snapshot: { documentCount: number; linkedReturnStatus: string | null; linkedTaxYear: number | null }
  docs: { file_name: string; mime_type: string; scan_status: string }[]
  organizerAnswers: { question_key: string; answer: string }[]
  taxYear: number | null
  entityType: string | null
  bookkeepingOutput: Record<string, unknown> | null
  taxOutput: Record<string, unknown> | null
}): string {
  const { input, snapshot, docs, organizerAnswers, taxYear, entityType, bookkeepingOutput, taxOutput } = opts

  const docList = docs.length
    ? docs.map((d) => `- ${redactSensitiveText(d.file_name)} (${d.mime_type}, ${d.scan_status})`).join("\n")
    : "_No documents on file._"
  const answersText = organizerAnswers.length
    ? organizerAnswers
        .map((a) => `- ${redactSensitiveText(a.question_key)}: ${redactSensitiveText(a.answer)}`)
        .join("\n")
    : "_No organizer answers on file._"

  const bookkeepingSummary =
    typeof bookkeepingOutput?.summary === "string" ? redactSensitiveText(bookkeepingOutput.summary) : "No bookkeeping summary available."
  const taxSummary = typeof taxOutput?.summary === "string" ? redactSensitiveText(taxOutput.summary) : "No tax-prep summary available."
  const taxMissingItems = Array.isArray(taxOutput?.missing_items)
    ? (taxOutput?.missing_items as unknown[]).filter((v): v is string => typeof v === "string")
    : []

  return [
    `## Task Goal\n${redactSensitiveText(input.taskGoal)}`,
    input.constraints ? `## Constraints\n${redactSensitiveText(input.constraints)}` : null,
    input.notes ? `## Internal Notes\n${redactSensitiveText(input.notes)}` : null,
    "## Client Context",
    `- Tax year: ${taxYear ?? "unknown"}`,
    `- Entity / service type: ${entityType ?? "unknown"}`,
    `- Documents on file: ${snapshot.documentCount}`,
    snapshot.linkedReturnStatus ? `- Linked return status: ${snapshot.linkedReturnStatus}` : null,
    input.latest_intake_snapshot?.staff_summary
      ? `- Intake summary: ${redactSensitiveText(input.latest_intake_snapshot.staff_summary)}`
      : null,
    "",
    `## Documents on File\n${docList}`,
    "",
    `## Organizer Answers\n${answersText}`,
    "",
    "## Related Agent Context",
    `- Latest bookkeeping summary: ${bookkeepingSummary}`,
    `- Latest tax-prep summary: ${taxSummary}`,
    taxMissingItems.length ? `- Existing missing items: ${taxMissingItems.map((x) => redactSensitiveText(x)).join("; ")}` : null,
    "",
    "## Instructions",
    "Build a cautious, advisor-ready draft. Return valid JSON matching the TaxAdvisoryOutput schema.",
    "Do not include any text before or after the JSON object.",
    "Set human_review_required to true.",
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
