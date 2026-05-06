import { z } from "zod"

export const EvidenceStatusSchema = z.enum([
  "supported",
  "missing",
  "attestation_needed",
  "allocation_needed",
  "reviewer_only",
])

export const RiskLevelSchema = z.enum(["low", "medium", "high", "do_not_claim"])

const defenseFactor = z.number().int().min(0).max(2)

export const DeductionItemSchema = z
  .object({
    name: z.string(),
    tax_category: z.string(),
    amount: z.number().nullable(),
    evidence_status: EvidenceStatusSchema,
    risk_level: RiskLevelSchema,
    business_purpose: z.string().nullable().optional(),
    required_support: z.string().nullable().optional(),
    rationale: z.string(),
    client_question: z.string().nullable().optional(),
    reviewer_note: z.string().nullable().optional(),
    recommended_action: z.enum(["include", "ask_client", "reviewer_only", "exclude"]),
    drake_mapping_note: z.string().nullable().optional(),
    /** 0 = no doc, 1 = attestation, 2 = linked source document */
    evidence_score: defenseFactor,
    /** 0 = unclear purpose, 1 = stated, 2 = tied to entity/activity */
    business_purpose_score: defenseFactor,
    /** 0 = unclear category, 1 = likely, 2 = clear prep mapping */
    tax_category_fit_score: defenseFactor,
    /** 0 = missing date/payee/amount, 1 = partial, 2 = full substantiation */
    substantiation_score: defenseFactor,
    /** 0 = high-risk/aggressive, 1 = moderate, 2 = routine/low-risk */
    routine_risk_score: defenseFactor,
  })
  .transform((d) => {
    const defense_total =
      d.evidence_score +
      d.business_purpose_score +
      d.tax_category_fit_score +
      d.substantiation_score +
      d.routine_risk_score
    const requires_senior_review =
      defense_total < 7 || d.risk_level === "high" || d.risk_level === "do_not_claim"
    return { ...d, defense_total, requires_senior_review }
  })

export type DeductionItem = z.infer<typeof DeductionItemSchema>

export const DocumentIndexItemSchema = z.object({
  file_name: z.string(),
  doc_type: z.string(),
  extracted_fields: z.record(z.unknown()),
  confidence: z.number().min(0).max(1),
  issues: z.array(z.string()),
})

export const TaxTransactionItemSchema = z.object({
  row_index: z.number().int(),
  posted_on: z.string().nullable(),
  description: z.string().nullable(),
  amount: z.number().nullable(),
  tax_category: z.string(),
  schedule_form: z.string().nullable().optional(),
  confidence: z.number().min(0).max(1),
  evidence_status: EvidenceStatusSchema,
  risk_level: RiskLevelSchema,
  client_question: z.string().nullable().optional(),
})

export const DrakePacketSchema = z.object({
  screen_checklist: z.array(z.object({
    screen: z.string(),
    items: z.array(z.string()),
    status: z.enum(["complete", "incomplete", "review_needed"]),
  })),
  source_document_index: z.array(z.string()),
  open_items: z.array(z.string()),
  preparer_notes: z.string(),
  reviewer_flags: z.array(z.string()),
})

export const AuditBinderIndexSchema = z.object({
  tabs: z.array(z.object({
    tab: z.string(),
    status: z.enum(["complete", "incomplete", "not_applicable"]),
    notes: z.string().optional(),
  })),
})

export const TaxAgentOutputSchema = z.object({
  agentKind: z.literal("tax"),
  document_index: z.array(DocumentIndexItemSchema),
  transaction_tax_summary: z.array(TaxTransactionItemSchema),
  deduction_matrix: z.array(DeductionItemSchema),
  missing_items: z.array(z.string()),
  drake_prep_packet: DrakePacketSchema,
  audit_binder_index: AuditBinderIndexSchema,
  summary: z.string(),
  recommended_next_steps: z.array(z.string()),
  reviewer_flags: z.array(z.string()),
  draft_client_message: z.string().optional(),
  export_artifact_ids: z.array(z.string()).optional(),
})

export type TaxAgentOutput = z.infer<typeof TaxAgentOutputSchema>
