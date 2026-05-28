export type AgentKind = "tax" | "bookkeeping" | "advisory"
export type BookkeepingMode = "quickbooks_partner" | "full_agent"

/** Mirrors `agent_runs.input_payload` from the web app queue form. */
export interface AgentRunInputPayload {
  agentKind?: AgentKind
  bookkeeping_mode?: BookkeepingMode
  primary_state?: string | null
  filing_states?: string[] | null
  multi_state_filer?: boolean | null
  moved_this_year?: boolean | null
  taskGoal: string
  priority?: string
  constraints?: string
  notes?: string
  taxYear?: number | null
  serviceType?: string | null
  retryOfRunId?: string
  /** Populated automatically from the latest intake snapshot before queuing. */
  latest_intake_snapshot?: {
    id: string
    staff_summary: string
    situation_keys: string[]
    created_at: string
  } | null
  /** For import-based runs: the batch ID created before the run was queued. */
  import_batch_id?: string | null
  /** True when queued from admin Test Area (entity_type = test_client). */
  test_area?: boolean
}

/** Shared snapshot data written into every run output (bookkeeping + tax + advisory). */
export interface AgentRunIntakeSnapshot {
  documentCount: number
  linkedReturnStatus: string | null
  linkedTaxYear: number | null
  importBatchId?: string | null
}

/** Output shape for the Tax Agent. */
export interface TaxAgentOutputPayload {
  agentKind: "tax"
  summary: string
  intake_snapshot?: AgentRunIntakeSnapshot
  recommended_next_steps?: string[]
  draft_client_message?: string
  deduction_matrix?: DeductionItem[]
  missing_items?: string[]
  drake_packet_ref?: string | null
  audit_binder_ref?: string | null
  export_artifact_ids?: string[]
  approved_at?: string
  approved_by?: string
  published_client_message?: string
}

/** Output shape for the Bookkeeping Agent. */
export interface BookkeepingAgentOutputPayload {
  agentKind: "bookkeeping"
  operating_mode?: BookkeepingMode
  summary: string
  budget_summary?: BudgetSummary
  intake_snapshot?: AgentRunIntakeSnapshot
  recommended_next_steps?: string[]
  draft_client_message?: string
  classified_count?: number
  flagged_count?: number
  low_confidence_count?: number
  export_artifact_ids?: string[]
  approved_at?: string
  approved_by?: string
  published_client_message?: string
}

/** Output shape for the Tax Advisory Agent. */
export interface TaxAdvisoryAgentOutputPayload {
  agentKind: "advisory"
  summary: string
  advisory_category?: "individual_tax_savings" | "small_business_owner" | "real_estate" | "irs_notice" | "insurance_estate"
  intake_snapshot?: AgentRunIntakeSnapshot
  potential_savings_areas?: string[]
  risk_flags?: string[]
  missing_items?: string[]
  recommended_actions?: AdvisoryRecommendation[]
  budget_recommendations?: string[]
  recommended_next_steps?: string[]
  draft_client_message?: string
  confidence_score?: number
  assumptions?: string[]
  advisor_notes?: string
  insurance_review_needed?: boolean
  estate_planning_review_needed?: boolean
  retirement_strategy_needed?: boolean
  entity_review_needed?: boolean
  human_review_required?: boolean
  export_artifact_ids?: string[]
  approved_at?: string
  approved_by?: string
  published_client_message?: string
}

export interface AdvisoryRecommendation {
  recommendation: string
  why_it_matters: string
  potential_tax_impact: string
  required_documents: string[]
  risk_level: "low" | "medium" | "high"
  confidence_score: number
  human_review_required: boolean
  implementation_steps: string[]
}

export interface BudgetSummary {
  monthly_target_revenue: number | null
  projected_monthly_spend: number | null
  projected_monthly_net: number | null
  variance_to_target: number | null
  recommendations: string[]
}

export interface DeductionItem {
  name: string
  category: string
  amount: number | null
  evidence_status: "supported" | "missing" | "attestation_needed" | "allocation_needed" | "reviewer_only"
  risk_level: "low" | "medium" | "high" | "do_not_claim"
  rationale: string
  client_question?: string
  reviewer_note?: string
  recommended_action: "include" | "ask_client" | "reviewer_only" | "exclude"
  /** Deduction Defense Layer — each 0–2; total 0–10 computed server-side */
  evidence_score?: number
  business_purpose_score?: number
  tax_category_fit_score?: number
  substantiation_score?: number
  routine_risk_score?: number
  defense_total?: number
  requires_senior_review?: boolean
}

export type AgentRunOutputPayload =
  | TaxAgentOutputPayload
  | BookkeepingAgentOutputPayload
  | TaxAdvisoryAgentOutputPayload

export type AgentRunStatus =
  | "draft"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "approved"
  | "rejected"
  /** Input quality check failed — waiting for staff review before re-queuing. */
  | "paused"
  /** Fraud signals detected — hard stop, no further processing allowed. */
  | "blocked"

export interface AgentRunRow {
  id: string
  client_id: string
  tax_return_id: string | null
  requested_by: string
  status: AgentRunStatus
  agent_kind: AgentKind
  input_payload: AgentRunInputPayload & Record<string, unknown>
  output_payload: AgentRunOutputPayload | null
  error_message: string | null
  created_at: string
  updated_at: string
}
