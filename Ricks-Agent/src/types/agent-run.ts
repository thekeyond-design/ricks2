/** Mirrors `agent_runs.input_payload` from the web app queue form. */
export interface AgentRunInputPayload {
  taskGoal: string
  priority?: string
  constraints?: string
  notes?: string
  taxYear?: number | null
  serviceType?: string | null
  retryOfRunId?: string
}

/** Shape aligned with current stub output; extend as the real agent grows. */
export interface AgentRunOutputPayload {
  summary: string
  intake_snapshot?: {
    documentCount: number
    linkedReturnStatus: string | null
    linkedTaxYear: number | null
  }
  recommended_next_steps?: string[]
  draft_client_message?: string
  /** Set after staff approval in the web app; worker may omit. */
  approved_at?: string
  approved_by?: string
  published_client_message?: string
}

export type AgentRunStatus =
  | "draft"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "approved"
  | "rejected"

export interface AgentRunRow {
  id: string
  client_id: string
  tax_return_id: string | null
  requested_by: string
  status: AgentRunStatus
  input_payload: AgentRunInputPayload & Record<string, unknown>
  output_payload: AgentRunOutputPayload | null
  error_message: string | null
  created_at: string
  updated_at: string
}
