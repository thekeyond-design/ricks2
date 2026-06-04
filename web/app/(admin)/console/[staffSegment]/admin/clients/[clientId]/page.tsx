import { notFound } from "next/navigation"
import { createAdminClient } from "@/lib/supabase/admin"
import { NotesEditor } from "@/components/admin/notes-editor"
import { ClientFolderFlash } from "@/components/admin/client-folder-flash"
import { updateReturnStatus } from "@/app/(admin)/console/[staffSegment]/admin/dashboard/actions"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"
import { sendStaffMessage } from "./message-actions"
import { createTaxReturn } from "./return-actions"
import {
  queueAgentRun,
  approveAgentRun,
  rejectAgentRun,
  rerunRejectedAgentRun,
  updateClientBookkeepingMode,
} from "./agent-actions"
import { getExportArtifacts } from "./import-actions"
import { AgentImportDock } from "@/components/admin/agent-import-dock"
import { Calendar, MessageSquare, Bot, Sparkles, ClipboardList } from "lucide-react"
import type { ReturnStatus, Message, AgentRun, AgentRunStatus } from "@/types/database"
import { ClientDigitalFolder, type ClientTimelineEvent } from "@/components/admin/client-digital-folder"
import { ClientFolderDocumentsPanel } from "@/components/admin/client-folder-documents-panel"

const STATUS_OPTIONS: { value: ReturnStatus; label: string }[] = [
  { value: "received",      label: "Received" },
  { value: "missing_items", label: "Missing Items" },
  { value: "in_review",     label: "In Review" },
  { value: "ready_to_sign", label: "Ready to Sign" },
  { value: "filed",         label: "Filed" },
  { value: "complete",      label: "Complete" },
]

const SERVICE_LABELS: Record<string, string> = {
  individual_tax: "Individual Tax Return",
  business_tax:   "Business Tax Return",
  bookkeeping:    "Bookkeeping",
  payroll:        "Payroll",
  advisory:       "Advisory",
  prior_year:     "Prior Year Return",
  irs_notice:     "IRS Notice Response",
}

const AGENT_STATUS_LABELS: Record<AgentRunStatus, string> = {
  draft: "Draft",
  queued: "Queued",
  running: "Running",
  paused: "Paused",
  blocked: "Blocked",
  completed: "Completed",
  failed: "Failed",
  approved: "Approved",
  rejected: "Rejected",
}

const BOOKKEEPING_MODE_LABELS: Record<"quickbooks_partner" | "full_agent", string> = {
  quickbooks_partner: "QuickBooks Partner Mode",
  full_agent: "Full Agent Mode",
}

function formatBytes(bytes: number) {
  if (bytes < 1024)        return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function buildAtAGlance(
  returns: { status: ReturnStatus }[],
  documents: { scan_status: string }[]
): string {
  const r = returns[0]
  if (!r) return "New folder — create a return to start tracking status and documents."
  if (r.status === "missing_items") return "Awaiting items from the client before prep can continue."
  if (r.status === "in_review") return "Return is in internal review."
  if (r.status === "ready_to_sign") return "Ready for client signature."
  const flagged = documents.filter((d) => d.scan_status === "flagged").length
  if (flagged > 0) return `${flagged} document(s) flagged for staff scan review.`
  return `Current return status: ${r.status.replace(/_/g, " ")}.`
}

export default async function ClientFolderPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string; staffSegment: string }>
  searchParams: Promise<{ returnCreated?: string; returnError?: string }>
}) {
  const { clientId, staffSegment } = await params
  const sp = await searchParams
  const supabase = createAdminClient()

  const clientRes  = await supabase.from("clients").select("id, profile_id, entity_name, entity_type, primary_state, filing_states, multi_state_filer, moved_this_year, bookkeeping_mode, needs_bookkeeping, uses_quickbooks, onboarding_completed_at").eq("id", clientId).single() as unknown as { data: { id: string; profile_id: string; entity_name: string | null; entity_type: string | null; primary_state: string | null; filing_states: string[] | null; multi_state_filer: boolean | null; moved_this_year: boolean | null; bookkeeping_mode: "quickbooks_partner" | "full_agent" | null; needs_bookkeeping: boolean | null; uses_quickbooks: boolean | null; onboarding_completed_at: string | null } | null; error: unknown }
  if (!clientRes.data) notFound()
  const client = clientRes.data

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() } as never)
    .eq("client_id", clientId)
    .eq("sender_role", "client")
    .is("read_at", null)

  const [returnsRes, docsRes, profileRes, messagesRes, agentRunsRes, intakeRes, artifactsRes] = await Promise.all([
    supabase.from("tax_returns").select("id, tax_year, service_type, status, internal_notes, created_at, updated_at").eq("client_id", clientId).order("tax_year", { ascending: false }),
    supabase
      .from("documents")
      .select("id, file_name, file_path, file_size, mime_type, scan_status, document_purpose, tax_return_id, created_at")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("full_name, phone").eq("id", client.profile_id).single(),
    supabase.from("messages").select("id, sender_role, body, created_at").eq("client_id", clientId).order("created_at", { ascending: true }),
    supabase
      .from("agent_runs")
      .select("id, status, tax_return_id, input_payload, output_payload, error_message, created_at, updated_at")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .limit(24),
    supabase
      .from("intake_snapshots")
      .select("id, situation_keys, staff_summary, created_at, profile_id")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .limit(5),
    getExportArtifacts(clientId),
  ])

  const returns   = (returnsRes.data ?? []) as { id: string; tax_year: number; service_type: string; status: ReturnStatus; internal_notes: string | null; created_at: string; updated_at: string }[]
  const documents = (docsRes.data ?? []) as {
    id: string
    file_name: string
    file_path: string
    file_size: number
    mime_type: string
    scan_status: string
    document_purpose: string | null
    tax_return_id: string | null
    created_at: string
  }[]
  const profile   = profileRes.data as { full_name: string | null; phone: string | null } | null
  const messages  = (messagesRes.data ?? []) as Pick<Message, "id" | "sender_role" | "body" | "created_at">[]
  const agentRuns = (agentRunsRes.data ?? []) as Pick<
    AgentRun,
    "id" | "status" | "tax_return_id" | "input_payload" | "output_payload" | "error_message" | "created_at" | "updated_at"
  >[]
  const intakeSnapshots = (intakeRes.data ?? []) as {
    id: string
    situation_keys: string[]
    staff_summary: string
    created_at: string
    profile_id: string | null
  }[]
  const recentArtifacts = (artifactsRes ?? []) as {
    id: string
    agent_kind: "tax" | "bookkeeping" | "advisory"
    format: string
    file_name: string
    content_hash: string
    created_at: string
  }[]
  const activeReturn = returns[0] ?? null
  const bookkeepingMode = client.bookkeeping_mode === "quickbooks_partner" ? "quickbooks_partner" : "full_agent"
  const onboardingNeedsBookkeeping =
    client.needs_bookkeeping === null ? "Not answered yet" : client.needs_bookkeeping ? "Yes" : "No"
  const onboardingQuickBooks =
    client.needs_bookkeeping === false
      ? "Not applicable"
      : client.uses_quickbooks === null
        ? "Not answered yet"
        : client.uses_quickbooks
          ? "Yes"
          : "No"
  const onboardingMultiState =
    client.multi_state_filer === null ? "Not answered yet" : client.multi_state_filer ? "Yes" : "No"
  const onboardingMovedStates =
    client.moved_this_year === null ? "Not answered yet" : client.moved_this_year ? "Yes" : "No"
  const onboardingFilingStates = (client.filing_states ?? []).length
    ? (client.filing_states ?? []).join(", ")
    : "Not answered yet"
  const defaultTaxYear = activeReturn?.tax_year ?? new Date().getFullYear() - 1
  const defaultServiceType = activeReturn?.service_type ?? "individual_tax"

  const currentTaxYear = new Date().getFullYear() - 1
  const adminBase = getStaffAdminBasePath()

  const atAGlance = buildAtAGlance(returns, documents)

  const timeline: ClientTimelineEvent[] = [
    ...documents.map((d) => ({
      kind: "document" as const,
      id: d.id,
      at: d.created_at,
      file_name: d.file_name,
      subtitle: `${formatBytes(d.file_size)} · ${d.scan_status}`,
      scan_status: d.scan_status,
      mime_type: d.mime_type,
    })),
    ...messages.map((m) => ({
      kind: "message" as const,
      id: m.id,
      at: m.created_at,
      sender_role: m.sender_role,
      body: m.body,
    })),
    ...agentRuns.map((r) => {
      const input = (r.input_payload ?? {}) as Record<string, unknown>
      const goal = typeof input.taskGoal === "string" ? input.taskGoal : "Agent run"
      return {
        kind: "agent" as const,
        id: r.id,
        at: r.updated_at ?? r.created_at,
        status: r.status,
        goal,
      }
    }),
  ]

  const agentLogicRuns = agentRuns.map((r) => ({
    id: r.id,
    created_at: r.created_at,
    status: r.status,
    input_payload: (r.input_payload ?? null) as Record<string, unknown> | null,
    output_payload: (r.output_payload ?? null) as Record<string, unknown> | null,
    error_message: r.error_message,
  }))

  return (
    <div className="space-y-6">
      <ClientFolderFlash returnCreated={sp.returnCreated} returnError={sp.returnError} />

      <ClientDigitalFolder
        clientId={clientId}
        adminBase={adminBase}
        sidebar={{
          displayName: profile?.full_name ?? "Unknown Client",
          entityType: client.entity_type,
          entityName: client.entity_name,
          phone: profile?.phone ?? null,
          primaryState: client.primary_state,
          atAGlance,
          docCount: documents.length,
          returnCount: returns.length,
        }}
        timeline={timeline}
        agentLogicRuns={agentLogicRuns}
      >
      <section className="rounded-xl border bg-white p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" /> Open new return
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Creates a return record for tracking status, documents, and agent runs. One per tax year and service type.
          </p>
        </div>
        <form action={createTaxReturn} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <input type="hidden" name="clientId" value={clientId} />
          <label className="text-xs text-muted-foreground space-y-1 sm:col-span-1">
            <span className="font-semibold text-foreground">Tax year</span>
            <input
              type="number"
              name="taxYear"
              required
              defaultValue={currentTaxYear}
              min={2000}
              max={2100}
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
            />
          </label>
          <label className="text-xs text-muted-foreground space-y-1 sm:col-span-1">
            <span className="font-semibold text-foreground">Service type</span>
            <select
              name="serviceType"
              required
              defaultValue="individual_tax"
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
            >
              <option value="individual_tax">Individual tax</option>
              <option value="business_tax">Business tax</option>
              <option value="bookkeeping">Bookkeeping</option>
              <option value="payroll">Payroll</option>
              <option value="advisory">Advisory</option>
              <option value="prior_year">Prior year</option>
              <option value="irs_notice">IRS notice</option>
            </select>
          </label>
          <div className="sm:col-span-2 lg:col-span-2 flex justify-end">
            <button
              type="submit"
              className="h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90 transition-colors"
            >
              Create return
            </button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground" /> Tax Returns
        </h2>
        {returns.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
            No returns on file yet. Use &quot;Open new return&quot; above to create the first return for this client.
          </div>
        ) : (
          <div className="space-y-4">
            {returns.map((ret) => {
              return (
                <div key={ret.id} className="rounded-xl border bg-white shadow-sm p-5">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <p className="font-semibold text-foreground">
                        {ret.tax_year} · {SERVICE_LABELS[ret.service_type] ?? ret.service_type}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Opened {new Date(ret.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} ·
                        Updated {new Date(ret.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                    {/* status select — server action via form */}
                    <form action={async (fd: FormData) => {
                      "use server"
                      const status = fd.get("status") as ReturnStatus
                      await updateReturnStatus(ret.id, status)
                    }}>
                      <select
                        name="status"
                        defaultValue={ret.status}
                        onChange={(e) => (e.target.form as HTMLFormElement).requestSubmit()}
                        className="rounded-full border border-border bg-white px-3 py-1 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-gold"
                      >
                        {STATUS_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    </form>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5">Internal Notes</p>
                    <NotesEditor returnId={ret.id} initialNotes={ret.internal_notes} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <ClientFolderDocumentsPanel
        clientId={clientId}
        documents={documents}
        returns={returns}
        serviceLabels={SERVICE_LABELS}
      />

      <section>
        <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-muted-foreground" /> Saved intake checklists
        </h2>
        {intakeSnapshots.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-muted/20 px-4 py-6 text-sm text-muted-foreground">
            No discovery summaries linked yet. When a client completes &quot;Sound familiar&quot; and links their draft,
            it appears here and flows into new agent runs.
          </div>
        ) : (
          <div className="space-y-3">
            {intakeSnapshots.map((snap) => (
              <div key={snap.id} className="rounded-xl border bg-white p-4 shadow-sm space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    {new Date(snap.created_at).toLocaleString("en-US", {
                      timeZone: "America/New_York",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    Eastern
                  </p>
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {snap.profile_id ? "Linked to client" : "Unlinked"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {snap.situation_keys.map((k) => (
                    <span key={k} className="rounded-full bg-gold-pale px-2 py-0.5 text-[10px] font-semibold text-navy">
                      {k.replaceAll("_", " ")}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-foreground leading-relaxed line-clamp-4">{snap.staff_summary}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* messages */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-muted-foreground" /> Secure Messages
        </h2>
        <div className="rounded-xl border bg-white shadow-sm">
          {messages.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-muted-foreground">
              No messages yet.
            </div>
          ) : (
            <div className="max-h-[380px] overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((msg) => {
                const staffMessage = msg.sender_role === "staff"
                return (
                  <div key={msg.id} className={`flex ${staffMessage ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                        staffMessage ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                      <p className={`mt-1 text-[11px] ${staffMessage ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {new Date(msg.created_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <form action={sendStaffMessage} className="rounded-xl border bg-white p-4 shadow-sm space-y-3">
          <input type="hidden" name="clientId" value={clientId} />
          <label htmlFor="staff-body" className="text-sm font-medium text-foreground">
            Reply to client
          </label>
          <textarea
            id="staff-body"
            name="body"
            required
            rows={4}
            maxLength={2000}
            placeholder="Send a secure message to this client..."
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Send Reply
            </button>
          </div>
        </form>
      </section>

      {/* agent dock */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Bot className="w-4 h-4 text-muted-foreground" /> Co-Pilot Agent Dock
        </h2>

        {/* Import / Export rail */}
        <AgentImportDock
          clientId={clientId}
          taxReturnId={activeReturn?.id ?? null}
          staffSegment={staffSegment}
          recentArtifacts={recentArtifacts}
        />

        <div className="rounded-xl border bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">Prepare and queue co-pilot run</p>
              <p className="text-xs text-muted-foreground mt-1">
                Configure the goal and handoff context. Outputs are draft-only and designed for staff review before posting to Drake/QuickBooks workflows.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-pale px-2.5 py-1 text-[11px] font-semibold text-navy">
              <Sparkles className="w-3 h-3" /> Human review required
            </span>
          </div>

          <form action={updateClientBookkeepingMode} className="rounded-lg border border-border/70 bg-muted/20 p-3 flex flex-wrap items-end gap-3">
            <input type="hidden" name="clientId" value={clientId} />
            <label className="text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground">Bookkeeping Operating Mode</span>
              <select
                name="bookkeepingMode"
                defaultValue={bookkeepingMode}
                className="w-64 rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              >
                <option value="full_agent">Full Agent Mode (no QuickBooks)</option>
                <option value="quickbooks_partner">QuickBooks Partner Mode</option>
              </select>
            </label>
            <button
              type="submit"
              className="h-10 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-muted/60 transition-colors"
            >
              Save Mode
            </button>
            <p className="text-[11px] text-muted-foreground">
              Current mode: {BOOKKEEPING_MODE_LABELS[bookkeepingMode]}
            </p>
          </form>
          <div className="rounded-lg border border-border/70 bg-white px-3 py-2">
            <p className="text-[11px] font-semibold text-foreground">Client onboarding profile</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Primary state: {client.primary_state ?? "Not answered yet"} · Filing states: {onboardingFilingStates}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Multi-state filer: {onboardingMultiState} · Moved states this year: {onboardingMovedStates}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Needs bookkeeping: {onboardingNeedsBookkeeping} · Uses QBO: {onboardingQuickBooks}
              {client.onboarding_completed_at
                ? ` · Completed ${new Date(client.onboarding_completed_at).toLocaleDateString("en-US")}`
                : " · Onboarding not completed"}
            </p>
          </div>

          <form action={queueAgentRun} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="clientId" value={clientId} />
            <label className="text-xs text-muted-foreground space-y-1 md:col-span-2">
              <span className="font-semibold text-foreground">Agent Type</span>
              <select
                name="agentKind"
                defaultValue="tax"
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              >
                <option value="tax">Tax Agent</option>
                <option value="bookkeeping">Bookkeeping Agent</option>
                <option value="advisory">Tax Advisory Agent</option>
              </select>
            </label>
            <label className="text-xs text-muted-foreground space-y-1 md:col-span-2">
              <span className="font-semibold text-foreground">Import Batch ID (optional)</span>
              <input
                type="text"
                name="importBatchId"
                placeholder="Paste batch ID from an import above to include transaction data"
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-gold"
              />
            </label>
            <label className="text-xs text-muted-foreground space-y-1 md:col-span-2">
              <span className="font-semibold text-foreground">Link to return (optional)</span>
              <select
                name="taxReturnId"
                defaultValue={activeReturn?.id ?? ""}
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              >
                <option value="">No specific return</option>
                {returns.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.tax_year} · {SERVICE_LABELS[r.service_type] ?? r.service_type} ({r.status})
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground">Tax Year</span>
              <input
                type="number"
                name="taxYear"
                defaultValue={defaultTaxYear}
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              />
            </label>

            <label className="text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground">Service Type</span>
              <select
                name="serviceType"
                defaultValue={defaultServiceType}
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              >
                <option value="individual_tax">Individual Tax</option>
                <option value="business_tax">Business Tax</option>
                <option value="bookkeeping">Bookkeeping</option>
                <option value="payroll">Payroll</option>
                <option value="advisory">Advisory</option>
                <option value="prior_year">Prior Year</option>
                <option value="irs_notice">IRS Notice</option>
              </select>
            </label>

            <label className="text-xs text-muted-foreground space-y-1 md:col-span-2">
              <span className="font-semibold text-foreground">Primary Goal</span>
              <input
                type="text"
                name="taskGoal"
                required
                placeholder="Example: Prepare draft missing-items checklist and client-safe update"
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              />
            </label>

            <label className="text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground">Priority</span>
              <select
                name="priority"
                defaultValue="normal"
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <label className="text-xs text-muted-foreground space-y-1">
              <span className="font-semibold text-foreground">Constraints</span>
              <input
                type="text"
                name="constraints"
                placeholder="Example: No client-facing updates without approval"
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              />
            </label>

            <label className="text-xs text-muted-foreground space-y-1 md:col-span-2">
              <span className="font-semibold text-foreground">Internal Notes</span>
              <textarea
                name="notes"
                rows={3}
                placeholder="Any extra context for agent prep..."
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              />
            </label>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
              >
                Queue Co-Pilot Run
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-xl border bg-white shadow-sm divide-y">
          {agentRuns.length === 0 ? (
            <p className="px-4 py-8 text-sm text-muted-foreground">No agent runs yet.</p>
          ) : (
            agentRuns.map((run) => {
              const input = (run.input_payload ?? {}) as Record<string, unknown>
              const output = (run.output_payload ?? null) as Record<string, unknown> | null
              const steps = Array.isArray(output?.recommended_next_steps) ? (output?.recommended_next_steps as string[]) : []
              const snapshot = output?.intake_snapshot as { documentCount?: number } | undefined
              const draftClientMessage =
                typeof output?.draft_client_message === "string"
                  ? (output.draft_client_message as string).trim()
                  : ""
              const publishedClientMessage =
                typeof output?.published_client_message === "string"
                  ? (output.published_client_message as string).trim()
                  : ""
              const rejectReason =
                typeof output?.rejection_reason === "string" ? (output.rejection_reason as string) : null
              const canReview = run.status === "completed"

              return (
                <div key={run.id} className="px-4 py-4 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {(typeof input.taskGoal === "string" && input.taskGoal) || "Agent Run"}
                    </p>
                    <span className="text-[11px] font-semibold rounded-full px-2 py-0.5 bg-muted text-muted-foreground">
                      {AGENT_STATUS_LABELS[run.status]}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Created {new Date(run.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                    {run.updated_at !== run.created_at ? (
                      <> · Updated {new Date(run.updated_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</>
                    ) : null}
                  </p>

                  {snapshot && typeof snapshot.documentCount === "number" ? (
                    <p className="text-[11px] text-muted-foreground">
                      Intake snapshot: {snapshot.documentCount} document(s) on file
                    </p>
                  ) : null}

                  {typeof output?.summary === "string" ? (
                    <p className="text-sm text-foreground">{output.summary}</p>
                  ) : null}

                  {draftClientMessage ? (
                    <div className="rounded-md border border-blue-200 bg-blue-50 px-2 py-2">
                      <p className="text-[11px] font-semibold text-blue-800">Draft client message (not sent yet)</p>
                      <p className="mt-1 text-xs text-blue-900 whitespace-pre-wrap">{draftClientMessage}</p>
                    </div>
                  ) : null}

                  {publishedClientMessage ? (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-2">
                      <p className="text-[11px] font-semibold text-emerald-800">Published client message (sent on approval)</p>
                      <p className="mt-1 text-xs text-emerald-900 whitespace-pre-wrap">{publishedClientMessage}</p>
                    </div>
                  ) : null}

                  {steps.length > 0 ? (
                    <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1">
                      {steps.map((step, idx) => (
                        <li key={`${run.id}-${idx}`}>{step}</li>
                      ))}
                    </ul>
                  ) : null}

                  {run.error_message ? (
                    <p className="text-xs text-red-700 bg-red-50 rounded-md px-2 py-1">{run.error_message}</p>
                  ) : null}

                  {run.status === "rejected" && rejectReason ? (
                    <p className="text-xs text-amber-800 bg-amber-50 rounded-md px-2 py-1">Rejection note: {rejectReason}</p>
                  ) : null}

                  {run.status === "rejected" ? (
                    <form action={rerunRejectedAgentRun} className="pt-1">
                      <input type="hidden" name="runId" value={run.id} />
                      <input type="hidden" name="clientId" value={clientId} />
                      <button
                        type="submit"
                        className="rounded-md border border-navy/30 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
                      >
                        Re-run agent from this intake
                      </button>
                    </form>
                  ) : null}

                  <a
                    href={`${adminBase}/clients/${clientId}/runs/${run.id}`}
                    className="inline-flex text-xs font-semibold text-navy hover:underline"
                  >
                    Open full run output
                  </a>

                  {canReview ? (
                    <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-end">
                      <form action={approveAgentRun} className="flex">
                        <input type="hidden" name="runId" value={run.id} />
                        <input type="hidden" name="clientId" value={clientId} />
                        <button
                          type="submit"
                          className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                        >
                          Approve
                        </button>
                      </form>
                      <form action={rejectAgentRun} className="flex flex-1 flex-col gap-2 min-w-[200px] max-w-md">
                        <input type="hidden" name="runId" value={run.id} />
                        <input type="hidden" name="clientId" value={clientId} />
                        <label className="text-[11px] font-medium text-foreground">
                          Reject (optional note)
                          <textarea
                            name="reason"
                            rows={2}
                            maxLength={500}
                            placeholder="Why discard this output?"
                            className="mt-1 w-full rounded-md border border-border bg-white px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-gold"
                          />
                        </label>
                        <button
                          type="submit"
                          className="self-start rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-amber-500 hover:text-amber-700 transition-colors"
                        >
                          Reject
                        </button>
                      </form>
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
        </div>
      </section>
      </ClientDigitalFolder>
    </div>
  )
}
