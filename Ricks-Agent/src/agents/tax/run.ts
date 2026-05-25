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
    parsed = TaxAgentOutputSchema.parse(normalizeTaxOutput(json))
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
    "Support prior-year work without assuming current-year-only rules (example: 2023 back taxes).",
    "Include state-aware reviewer notes when filing location context indicates multi-state or moved-state scenarios.",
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

function normalizeTaxOutput(raw: unknown): Record<string, unknown> {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const asObjArray = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? (v as Record<string, unknown>[]) : [])
  const strArray = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      : []
  const toNum = (v: unknown, fallback = 0): number =>
    typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && Number.isFinite(Number(v)) ? Number(v) : fallback
  const normEvidence = (v: unknown): "supported" | "missing" | "attestation_needed" | "allocation_needed" | "reviewer_only" => {
    const s = typeof v === "string" ? v.toLowerCase().replace(/\s+/g, "_") : ""
    if (s === "supported" || s === "missing" || s === "attestation_needed" || s === "allocation_needed" || s === "reviewer_only") return s
    if (s.includes("attestation")) return "attestation_needed"
    if (s.includes("allocation")) return "allocation_needed"
    if (s.includes("review")) return "reviewer_only"
    return "missing"
  }
  const normRisk = (v: unknown): "low" | "medium" | "high" | "do_not_claim" => {
    const s = typeof v === "string" ? v.toLowerCase().replace(/\s+/g, "_") : ""
    if (s === "low" || s === "medium" || s === "high" || s === "do_not_claim") return s
    if (s === "moderate") return "medium"
    if (s.includes("do_not") || s.includes("exclude")) return "do_not_claim"
    return "medium"
  }
  const normAction = (v: unknown): "include" | "ask_client" | "reviewer_only" | "exclude" => {
    const s = typeof v === "string" ? v.toLowerCase().replace(/\s+/g, "_") : ""
    if (s === "include" || s === "ask_client" || s === "reviewer_only" || s === "exclude") return s
    if (s.includes("ask") || s.includes("attestation") || s.includes("confirm")) return "ask_client"
    if (s.includes("review")) return "reviewer_only"
    if (s.includes("exclude") || s.includes("do_not")) return "exclude"
    return "reviewer_only"
  }
  const normStatus = (v: unknown): "complete" | "incomplete" | "review_needed" => {
    const s = typeof v === "string" ? v.toLowerCase() : ""
    if (s === "complete" || s === "incomplete" || s === "review_needed") return s
    if (s.includes("complete")) return "complete"
    if (s.includes("review")) return "review_needed"
    return "incomplete"
  }
  const normTabStatus = (v: unknown): "complete" | "incomplete" | "not_applicable" => {
    const s = typeof v === "string" ? v.toLowerCase() : ""
    if (s === "complete" || s === "incomplete" || s === "not_applicable") return s
    if (s.includes("n/a") || s.includes("not")) return "not_applicable"
    if (s.includes("complete")) return "complete"
    return "incomplete"
  }

  const docsRaw = asObjArray(src.document_index ?? src.documents)
  const docIndex = docsRaw.map((d, idx) => ({
    file_name:
      (typeof d.file_name === "string" && d.file_name) ||
      (typeof d.name === "string" && d.name) ||
      `document-${idx + 1}`,
    doc_type:
      (typeof d.doc_type === "string" && d.doc_type) ||
      (typeof d.type === "string" && d.type) ||
      "unknown",
    extracted_fields:
      d.extracted_fields && typeof d.extracted_fields === "object" && !Array.isArray(d.extracted_fields)
        ? d.extracted_fields
        : {},
    confidence: Math.max(0, Math.min(1, toNum(d.confidence, 0.65))),
    issues: strArray(d.issues),
  }))

  const txRaw = asObjArray(src.transaction_tax_summary ?? src.transaction_summary ?? src.transactions)
  const txSummary = txRaw.map((t, idx) => ({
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
    tax_category:
      (typeof t.tax_category === "string" && t.tax_category) ||
      (typeof t.category === "string" && t.category) ||
      "uncategorized",
    schedule_form: typeof t.schedule_form === "string" ? t.schedule_form : undefined,
    confidence: Math.max(0, Math.min(1, toNum(t.confidence, 0.6))),
    evidence_status: normEvidence(t.evidence_status),
    risk_level: normRisk(t.risk_level),
    client_question:
      typeof t.client_question === "string" && t.client_question.trim().length > 0
        ? t.client_question
        : undefined,
  }))

  const dedRaw = asObjArray(src.deduction_matrix ?? src.deductions)
  const deductionMatrix = dedRaw.map((d, idx) => {
    const risk = normRisk(d.risk_level)
    const evidence = normEvidence(d.evidence_status)
    const e = Math.max(0, Math.min(2, Math.round(toNum(d.evidence_score, evidence === "supported" ? 2 : 1))))
    const b = Math.max(0, Math.min(2, Math.round(toNum(d.business_purpose_score, 1))))
    const c = Math.max(0, Math.min(2, Math.round(toNum(d.tax_category_fit_score, 1))))
    const s = Math.max(0, Math.min(2, Math.round(toNum(d.substantiation_score, 1))))
    const r = Math.max(0, Math.min(2, Math.round(toNum(d.routine_risk_score, risk === "high" ? 0 : 1))))
    return {
      name:
        (typeof d.name === "string" && d.name) ||
        (typeof d.deduction === "string" && d.deduction) ||
        `deduction_${idx + 1}`,
      tax_category:
        (typeof d.tax_category === "string" && d.tax_category) ||
        (typeof d.category === "string" && d.category) ||
        "other",
      amount:
        typeof d.amount === "number"
          ? d.amount
          : typeof d.amount === "string" && Number.isFinite(Number(d.amount))
          ? Number(d.amount)
          : null,
      evidence_status: evidence,
      risk_level: risk,
      business_purpose:
        typeof d.business_purpose === "string" ? d.business_purpose : undefined,
      required_support:
        typeof d.required_support === "string" ? d.required_support : undefined,
      rationale:
        (typeof d.rationale === "string" && d.rationale) ||
        "Requires reviewer validation.",
      client_question:
        typeof d.client_question === "string" && d.client_question.trim().length > 0
          ? d.client_question
          : undefined,
      reviewer_note:
        typeof d.reviewer_note === "string" && d.reviewer_note.trim().length > 0
          ? d.reviewer_note
          : undefined,
      recommended_action: normAction(d.recommended_action),
      drake_mapping_note:
        typeof d.drake_mapping_note === "string" ? d.drake_mapping_note : undefined,
      evidence_score: e,
      business_purpose_score: b,
      tax_category_fit_score: c,
      substantiation_score: s,
      routine_risk_score: r,
    }
  })

  const drakeSrc =
    src.drake_prep_packet && typeof src.drake_prep_packet === "object" ? (src.drake_prep_packet as Record<string, unknown>) : {}
  const screenRaw = Array.isArray(drakeSrc.screen_checklist) ? drakeSrc.screen_checklist : []
  const screenChecklist = screenRaw.map((item) => {
    if (typeof item === "string") {
      return {
        screen: item,
        items: [],
        status: "review_needed" as const,
      }
    }
    const obj = (item ?? {}) as Record<string, unknown>
    return {
      screen:
        (typeof obj.screen === "string" && obj.screen) ||
        (typeof obj.name === "string" && obj.name) ||
        "Review screen",
      items: strArray(obj.items),
      status: normStatus(obj.status),
    }
  })

  const sourceDocIndex = strArray(drakeSrc.source_document_index).length
    ? strArray(drakeSrc.source_document_index)
    : docIndex.map((d) => d.file_name)

  const missingItems = strArray(src.missing_items)
  const reviewerFlags = strArray(drakeSrc.reviewer_flags ?? src.reviewer_flags ?? src.risk_flags)

  const binderSrc =
    src.audit_binder_index && typeof src.audit_binder_index === "object"
      ? (src.audit_binder_index as Record<string, unknown>)
      : {}
  const tabsRaw = asObjArray(binderSrc.tabs)
  const tabs =
    tabsRaw.length > 0
      ? tabsRaw.map((t) => ({
          tab: (typeof t.tab === "string" && t.tab) || "Uncategorized",
          status: normTabStatus(t.status),
          notes: typeof t.notes === "string" ? t.notes : undefined,
        }))
      : [
          { tab: "Source Documents", status: "incomplete" as const, notes: "Review document index" },
          { tab: "Deduction Matrix", status: "incomplete" as const, notes: "Reviewer verification needed" },
          { tab: "Open Items", status: "incomplete" as const, notes: "Resolve before filing" },
        ]

  return {
    agentKind: "tax",
    document_index: docIndex,
    transaction_tax_summary: txSummary,
    deduction_matrix: deductionMatrix,
    missing_items: missingItems,
    drake_prep_packet: {
      screen_checklist: screenChecklist,
      source_document_index: sourceDocIndex,
      open_items: strArray(drakeSrc.open_items).length ? strArray(drakeSrc.open_items) : missingItems,
      preparer_notes:
        typeof drakeSrc.preparer_notes === "string"
          ? drakeSrc.preparer_notes
          : Array.isArray(drakeSrc.preparer_notes)
          ? (drakeSrc.preparer_notes as unknown[]).filter((v): v is string => typeof v === "string").join("; ")
          : "Prepared for reviewer confirmation.",
      reviewer_flags: reviewerFlags,
    },
    audit_binder_index: {
      tabs,
    },
    summary:
      (typeof src.summary === "string" && src.summary) ||
      "Tax prep draft generated. Human reviewer approval required before filing decisions.",
    recommended_next_steps: strArray(src.recommended_next_steps),
    reviewer_flags: reviewerFlags,
    draft_client_message:
      typeof src.draft_client_message === "string" ? src.draft_client_message : undefined,
  }
}
