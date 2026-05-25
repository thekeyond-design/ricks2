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
    parsed = TaxAdvisoryOutputSchema.parse(normalizeAdvisoryOutput(json))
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
    recommended_actions: parsed.recommended_actions,
    budget_recommendations: parsed.budget_recommendations,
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
    "Support prior-year strategy context (for example 2023 back-tax advisory) without assuming current-year-only guidance.",
    "Include budget_recommendations whenever cash flow or spend optimization opportunities are inferable.",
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

function normalizeAdvisoryOutput(raw: unknown): Record<string, unknown> {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const asArray = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      : []

  const toBool = (v: unknown, fallback = false): boolean =>
    typeof v === "boolean" ? v : fallback
  const toConfidence = (v: unknown): number => {
    if (typeof v === "number" && Number.isFinite(v)) return Math.max(0, Math.min(100, v))
    if (typeof v === "string") {
      const n = Number(v.replace(/[^\d.]/g, ""))
      if (Number.isFinite(n)) return Math.max(0, Math.min(100, n))
    }
    return 65
  }
  const normalizeCategory = (v: unknown):
    | "individual_tax_savings"
    | "small_business_owner"
    | "real_estate"
    | "irs_notice"
    | "insurance_estate" => {
    const s = typeof v === "string" ? v.toLowerCase() : ""
    if (s.includes("individual")) return "individual_tax_savings"
    if (s.includes("real")) return "real_estate"
    if (s.includes("irs") || s.includes("notice") || s.includes("compliance")) return "irs_notice"
    if (s.includes("insurance") || s.includes("estate")) return "insurance_estate"
    return "small_business_owner"
  }

  const rawActions = Array.isArray(src.recommended_actions)
    ? src.recommended_actions
    : Array.isArray(src.recommendations)
    ? src.recommendations
    : []
  const budgetRecommendations = asArray(src.budget_recommendations ?? src.budget_focus_areas ?? src.cashflow_recommendations)

  const recommendedActions = rawActions.map((item) => {
    if (typeof item === "string") {
      return {
        recommendation: item,
        why_it_matters: "Potential planning opportunity identified from available facts.",
        potential_tax_impact: "Potential tax effect requires advisor confirmation.",
        required_documents: [],
        risk_level: "medium" as const,
        confidence_score: 60,
        human_review_required: true,
        implementation_steps: ["Review with advisor before implementation."],
      }
    }
    const obj = (item ?? {}) as Record<string, unknown>
    const riskRaw = typeof obj.risk_level === "string" ? obj.risk_level.toLowerCase() : ""
    const risk =
      riskRaw === "low" || riskRaw === "medium" || riskRaw === "high" ? riskRaw : ("medium" as const)
    return {
      recommendation:
        (typeof obj.recommendation === "string" && obj.recommendation) ||
        (typeof obj.action === "string" && obj.action) ||
        "Advisor follow-up required",
      why_it_matters:
        (typeof obj.why_it_matters === "string" && obj.why_it_matters) ||
        (typeof obj.rationale === "string" && obj.rationale) ||
        "Needs advisor review for impact and compliance.",
      potential_tax_impact:
        (typeof obj.potential_tax_impact === "string" && obj.potential_tax_impact) ||
        "Potential tax impact pending advisor confirmation.",
      required_documents: asArray(obj.required_documents),
      risk_level: risk,
      confidence_score: toConfidence(obj.confidence_score),
      human_review_required: true,
      implementation_steps: asArray(obj.implementation_steps),
    }
  })

  return {
    agentKind: "advisory",
    advisory_category: normalizeCategory(src.advisory_category),
    summary:
      (typeof src.summary === "string" && src.summary) ||
      "Advisory draft generated. Human advisor review is required before client delivery.",
    potential_savings_areas: asArray(src.potential_savings_areas),
    risk_flags: asArray(src.risk_flags),
    missing_items: asArray(src.missing_items),
    recommended_actions: recommendedActions,
    budget_recommendations: budgetRecommendations,
    recommended_next_steps: asArray(src.recommended_next_steps),
    insurance_review_needed: toBool(src.insurance_review_needed),
    estate_planning_review_needed: toBool(src.estate_planning_review_needed),
    retirement_strategy_needed: toBool(src.retirement_strategy_needed),
    entity_review_needed: toBool(src.entity_review_needed),
    human_review_required: true,
    confidence_score: toConfidence(src.confidence_score),
    assumptions: asArray(src.assumptions),
    advisor_notes: (typeof src.advisor_notes === "string" && src.advisor_notes) || "",
    draft_client_message:
      typeof src.draft_client_message === "string" ? src.draft_client_message : undefined,
  }
}
