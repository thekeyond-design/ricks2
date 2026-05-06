export type AgentKind = "tax" | "bookkeeping"

/** Mirrors `agent_runs.input_payload` from the web app queue form. */
export interface AgentRunInputPayload {
  agentKind?: AgentKind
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
}

/** Shared snapshot data written into every run output (bookkeeping + tax). */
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
  summary: string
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

export type AgentRunOutputPayload = TaxAgentOutputPayload | BookkeepingAgentOutputPayload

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
