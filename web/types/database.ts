export type UserRole = "client" | "staff" | "admin"
export type AgentKind = "tax" | "bookkeeping" | "advisory"
export type BookkeepingMode = "quickbooks_partner" | "full_agent"

export type ReturnStatus =
  | "received"
  | "missing_items"
  | "in_review"
  | "ready_to_sign"
  | "filed"
  | "complete"

export type ServiceType =
  | "individual_tax"
  | "business_tax"
  | "bookkeeping"
  | "payroll"
  | "advisory"
  | "prior_year"
  | "irs_notice"

export type AppointmentChannel = "phone" | "virtual" | "in_person"

export type MessageSenderRole = "client" | "staff"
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

// ─── Supabase table row types ──────────────────────────────────────────────

export interface Profile {
  id: string                   // matches auth.users.id
  full_name: string | null
  phone: string | null
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  profile_id: string
  entity_name: string | null   // for business clients
  entity_type: string | null   // individual | llc | s_corp | c_corp | partnership
  primary_state: string | null
  bookkeeping_mode?: BookkeepingMode
  needs_bookkeeping?: boolean | null
  uses_quickbooks?: boolean | null
  filing_states?: string[] | null
  multi_state_filer?: boolean | null
  moved_this_year?: boolean | null
  onboarding_completed_at?: string | null
  created_at: string
}

export interface TaxReturn {
  id: string
  client_id: string
  tax_year: number
  service_type: ServiceType
  status: ReturnStatus
  assigned_staff_id: string | null
  internal_notes?: string | null // staff only — omit on client-facing selects
  created_at: string
  updated_at: string
}

export type DocumentSensitivityLevel =
  | "PUBLIC"
  | "INTERNAL"
  | "CONFIDENTIAL"
  | "TAX_RESTRICTED"
  | "TAX_IDENTITY"

export type DocumentPurpose = "general" | "tax" | "bookkeeping" | "advisory"

export interface Document {
  id: string
  client_id: string
  tax_return_id: string | null
  file_name: string
  file_path: string             // Supabase Storage path
  file_size: number
  mime_type: string
  uploaded_by: string           // profile id
  scan_status: "pending" | "clean" | "flagged"
  document_purpose?: DocumentPurpose
  /** SHA-256 of file bytes (hex) */
  file_hash?: string | null
  sensitivity_level?: DocumentSensitivityLevel
  created_at: string
}

export interface OrganizerAnswer {
  id: string
  client_id: string
  tax_year: number
  question_key: string
  answer: string                // JSON string for complex answers
  created_at: string
  updated_at: string
}

export interface Appointment {
  id: string
  client_id: string
  service_type: ServiceType
  channel: AppointmentChannel
  scheduled_at: string
  calcom_booking_id: string | null
  notes: string | null
  created_at: string
}

export interface Message {
  id: string
  client_id: string
  tax_return_id: string | null
  sender_id: string
  sender_role: MessageSenderRole
  body: string
  read_at: string | null
  created_at: string
}

export interface StaffMember {
  id: string
  profile_id: string
  role: "preparer" | "reviewer" | "admin"
  display_name: string
  created_at: string
}

export interface AgentRun {
  id: string
  client_id: string
  tax_return_id: string | null
  requested_by: string
  status: AgentRunStatus
  agent_kind: AgentKind
  input_payload: Record<string, unknown>
  output_payload: Record<string, unknown> | null
  error_message: string | null
  /** Populated when the input gate fires (paused or blocked). Null for normal runs. */
  validation_result: ValidationResult | null
  created_at: string
  updated_at: string
}

export interface ImportBatch {
  id: string
  client_id: string
  agent_run_id: string | null
  agent_kind: AgentKind
  tax_return_id: string | null
  label: string | null
  source_filename: string | null
  content_hash: string
  metadata: Record<string, unknown>
  created_by: string | null
  created_at: string
}

export interface NormalizedTransaction {
  id: string
  import_batch_id: string
  row_index: number
  posted_on: string | null
  description: string | null
  amount: number | null
  raw: Record<string, string>
  created_at: string
}

export interface ClassificationResult {
  id: string
  normalized_transaction_id: string
  agent_kind: AgentKind
  suggested_category: string
  confidence: number
  rationale: string | null
  risk_level: string
  evidence_status: string
  reviewer_status: string
  created_at: string
}

export interface ExportArtifact {
  id: string
  client_id: string
  agent_run_id: string
  agent_kind: AgentKind
  format: string
  file_name: string
  content: string
  content_hash: string
  metadata: Record<string, unknown>
  created_at: string
}

export interface AgentAuditEvent {
  id: string
  agent_run_id: string
  event_type: string
  details: Record<string, unknown>
  created_at: string
  event_hash: string | null
  previous_event_hash: string | null
}

export interface Consent {
  id: string
  client_id: string
  user_id: string
  consent_version: string
  consent_text: string
  ip_address: string | null
  user_agent: string | null
  accepted_at: string
}

export interface SecurityIncident {
  id: string
  severity: string
  category: string
  description: string
  status: string
  affected_client_ids: string[] | null
  detected_at: string
  resolved_at: string | null
  owner_id: string | null
  response_notes: string | null
}

export interface AuditLog {
  id: string
  client_id: string | null
  actor_id: string
  action: string                // "upload" | "view" | "sign" | "status_change" | "download"
  resource_type: string
  resource_id: string
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface IntakeSnapshot {
  id: string
  profile_id: string | null
  client_id: string | null
  situation_keys: string[]
  staff_summary: string
  source: string
  link_token: string
  created_at: string
}

export interface OnboardingQuote {
  id: string
  quote_token: string
  situation_keys: string[]
  staff_summary: string
  entry_path: "deposit" | "consultation"
  amount_cents: number
  currency: string
  status: "checkout_started" | "paid" | "cancelled"
  agreement_accepted_at: string
  stripe_checkout_session_id: string | null
  stripe_payment_intent_id: string | null
  paid_at: string | null
  recovery_email: string | null
  portal_signup_at: string | null
  created_at: string
}

export type ScheduledEmailStatus = "pending" | "sent" | "failed" | "cancelled"

export interface ScheduledEmail {
  id: string
  template_key: string
  to_email: string
  idempotency_key: string
  run_at: string
  status: ScheduledEmailStatus
  payload: Record<string, unknown>
  last_error: string | null
  sent_at: string | null
  created_at: string
}

export interface ExistingCustomerInvite {
  id: string
  email_normalized: string
  token_hash: string
  invited_by: string | null
  note: string | null
  expires_at: string
  used_at: string | null
  created_at: string
}

export type ExistingCustomerAccessRequestStatus = "pending" | "approved" | "denied" | "invited"

export interface ExistingCustomerAccessRequest {
  id: string
  email_normalized: string
  full_name: string | null
  client_note: string | null
  status: ExistingCustomerAccessRequestStatus
  reviewed_by: string | null
  reviewed_at: string | null
  denial_reason: string | null
  invite_id: string | null
  created_at: string
  updated_at: string
}

export interface PrecallSubmission {
  id: string
  email: string
  full_name: string | null
  goals: string
  source: string
  created_at: string
}

export interface LeadMagnetCapture {
  id: string
  email: string
  full_name: string | null
  magnet_key: string
  source: string
  consent: boolean
  ip_address: string | null
  user_agent: string | null
  created_at: string
}

export interface ValidationResult {
  decision: "clean" | "skewed" | "fraud"
  reasons: string[]
  signals: string[]
  checked_at: string
}

export interface ClientFlag {
  id: string
  client_id: string
  agent_run_id: string
  flag_type: string
  severity: "medium" | "high" | "critical"
  signals: string[]
  reasons: string[]
  alerted_at: string
  resolved_at: string | null
  resolved_by: string | null
  notes: string | null
  created_at: string
}

// ─── Composite / view types ────────────────────────────────────────────────

export interface ClientWithProfile {
  client: Client
  profile: Profile
}

export interface TaxReturnWithClient extends TaxReturn {
  client: Client & { profile: Profile }
  document_count: number
  unread_message_count: number
}

// ─── Supabase Database type (minimal — expand as needed) ───────────────────

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Partial<Profile>
        Update: Partial<Profile>
        Relationships: []
      }
      clients: {
        Row: Client
        Insert: Partial<Client>
        Update: Partial<Client>
        Relationships: []
      }
      tax_returns: {
        Row: TaxReturn
        Insert: Partial<TaxReturn>
        Update: Partial<TaxReturn>
        Relationships: []
      }
      documents: {
        Row: Document
        Insert: Partial<Document>
        Update: Partial<Document>
        Relationships: []
      }
      organizer_answers: {
        Row: OrganizerAnswer
        Insert: Partial<OrganizerAnswer>
        Update: Partial<OrganizerAnswer>
        Relationships: []
      }
      appointments: {
        Row: Appointment
        Insert: Partial<Appointment>
        Update: Partial<Appointment>
        Relationships: []
      }
      messages: {
        Row: Message
        Insert: Partial<Message>
        Update: Partial<Message>
        Relationships: []
      }
      staff_members: {
        Row: StaffMember
        Insert: Partial<StaffMember>
        Update: Partial<StaffMember>
        Relationships: []
      }
      agent_runs: {
        Row: AgentRun
        Insert: Partial<AgentRun>
        Update: Partial<AgentRun>
        Relationships: []
      }
      import_batches: {
        Row: ImportBatch
        Insert: Partial<ImportBatch>
        Update: Partial<ImportBatch>
        Relationships: []
      }
      normalized_transactions: {
        Row: NormalizedTransaction
        Insert: Partial<NormalizedTransaction>
        Update: Partial<NormalizedTransaction>
        Relationships: []
      }
      classification_results: {
        Row: ClassificationResult
        Insert: Partial<ClassificationResult>
        Update: Partial<ClassificationResult>
        Relationships: []
      }
      export_artifacts: {
        Row: ExportArtifact
        Insert: Partial<ExportArtifact>
        Update: Partial<ExportArtifact>
        Relationships: []
      }
      agent_audit_events: {
        Row: AgentAuditEvent
        Insert: Partial<AgentAuditEvent>
        Update: Partial<AgentAuditEvent>
        Relationships: []
      }
      consents: {
        Row: Consent
        Insert: Partial<Consent>
        Update: Partial<Consent>
        Relationships: []
      }
      security_incidents: {
        Row: SecurityIncident
        Insert: Partial<SecurityIncident>
        Update: Partial<SecurityIncident>
        Relationships: []
      }
      client_flags: {
        Row: ClientFlag
        Insert: Partial<ClientFlag>
        Update: Partial<ClientFlag>
        Relationships: []
      }
      audit_log: {
        Row: AuditLog
        Insert: Partial<AuditLog>
        Update: Partial<AuditLog>
        Relationships: []
      }
      intake_snapshots: {
        Row: IntakeSnapshot
        Insert: Partial<IntakeSnapshot>
        Update: Partial<IntakeSnapshot>
        Relationships: []
      }
      onboarding_quotes: {
        Row: OnboardingQuote
        Insert: Partial<OnboardingQuote>
        Update: Partial<OnboardingQuote>
        Relationships: []
      }
      lead_magnet_captures: {
        Row: LeadMagnetCapture
        Insert: Partial<LeadMagnetCapture>
        Update: Partial<LeadMagnetCapture>
        Relationships: []
      }
      scheduled_emails: {
        Row: ScheduledEmail
        Insert: Partial<ScheduledEmail>
        Update: Partial<ScheduledEmail>
        Relationships: []
      }
      precall_submissions: {
        Row: PrecallSubmission
        Insert: Partial<PrecallSubmission>
        Update: Partial<PrecallSubmission>
        Relationships: []
      }
      existing_customer_invites: {
        Row: ExistingCustomerInvite
        Insert: Partial<ExistingCustomerInvite>
        Update: Partial<ExistingCustomerInvite>
        Relationships: []
      }
      existing_customer_access_requests: {
        Row: ExistingCustomerAccessRequest
        Insert: Partial<ExistingCustomerAccessRequest>
        Update: Partial<ExistingCustomerAccessRequest>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      claim_intake_snapshot: { Args: { p_id: string; p_token: string }; Returns: boolean }
    }
    Enums: {
      user_role: UserRole
      return_status: ReturnStatus
      service_type: ServiceType
      appointment_channel: AppointmentChannel
      agent_run_status: AgentRunStatus
      agent_kind: AgentKind
    }
  }
}
