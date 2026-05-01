import { notFound } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { NotesEditor } from "@/components/admin/notes-editor"
import { ClientFolderFlash } from "@/components/admin/client-folder-flash"
import { DocumentDownloadButton } from "@/components/admin/document-download-button"
import { updateReturnStatus } from "@/app/(admin)/console/[staffSegment]/admin/dashboard/actions"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"
import { sendStaffMessage } from "./message-actions"
import { createTaxReturn } from "./return-actions"
import { updateDocumentScanStatus, assignDocumentToReturn } from "./document-actions"
import { queueAgentRun, approveAgentRun, rejectAgentRun, rerunRejectedAgentRun } from "./agent-actions"
import {
  ArrowLeft,
  User,
  FileText,
  Calendar,
  Building2,
  AlertCircle,
  MessageSquare,
  Bot,
  Sparkles,
  ClipboardList,
} from "lucide-react"
import type { ReturnStatus, Message, AgentRun, AgentRunStatus } from "@/types/database"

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

const SCAN_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "Processing",    color: "bg-muted text-muted-foreground" },
  clean:   { label: "Received",      color: "bg-emerald-50 text-emerald-700" },
  flagged: { label: "Review needed", color: "bg-red-50 text-red-700" },
}

const AGENT_STATUS_LABELS: Record<AgentRunStatus, string> = {
  draft: "Draft",
  queued: "Queued",
  running: "Running",
  completed: "Completed",
  failed: "Failed",
  approved: "Approved",
  rejected: "Rejected",
}

function formatBytes(bytes: number) {
  if (bytes < 1024)        return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default async function ClientFolderPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string }>
  searchParams: Promise<{ returnCreated?: string; returnError?: string }>
}) {
  const { clientId } = await params
  const sp = await searchParams
  const supabase = await createClient()

  const clientRes  = await supabase.from("clients").select("id, profile_id, entity_name, entity_type, primary_state").eq("id", clientId).single() as unknown as { data: { id: string; profile_id: string; entity_name: string | null; entity_type: string | null; primary_state: string | null } | null; error: unknown }
  if (!clientRes.data) notFound()
  const client = clientRes.data

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() } as never)
    .eq("client_id", clientId)
    .eq("sender_role", "client")
    .is("read_at", null)

  const [returnsRes, docsRes, profileRes, messagesRes, agentRunsRes, intakeRes] = await Promise.all([
    supabase.from("tax_returns").select("id, tax_year, service_type, status, internal_notes, created_at, updated_at").eq("client_id", clientId).order("tax_year", { ascending: false }),
    supabase
      .from("documents")
      .select("id, file_name, file_path, file_size, mime_type, scan_status, tax_return_id, created_at")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("full_name, phone").eq("id", client.profile_id).single(),
    supabase.from("messages").select("id, sender_role, body, created_at").eq("client_id", clientId).order("created_at", { ascending: true }),
    supabase
      .from("agent_runs")
      .select("id, status, tax_return_id, input_payload, output_payload, error_message, created_at, updated_at")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("intake_snapshots")
      .select("id, situation_keys, staff_summary, created_at, profile_id")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .limit(5),
  ])

  const returns   = (returnsRes.data ?? []) as { id: string; tax_year: number; service_type: string; status: ReturnStatus; internal_notes: string | null; created_at: string; updated_at: string }[]
  const documents = (docsRes.data ?? []) as {
    id: string
    file_name: string
    file_path: string
    file_size: number
    mime_type: string
    scan_status: string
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
  const activeReturn = returns[0] ?? null
  const defaultTaxYear = activeReturn?.tax_year ?? new Date().getFullYear() - 1
  const defaultServiceType = activeReturn?.service_type ?? "individual_tax"

  const currentTaxYear = new Date().getFullYear() - 1
  const adminBase = getStaffAdminBasePath()

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link href={`${adminBase}/clients`} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> All clients
        </Link>
        <span className="text-muted-foreground/50 hidden sm:inline">·</span>
        <Link href={`${adminBase}/dashboard`} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
          Dashboard
        </Link>
      </div>

      <ClientFolderFlash returnCreated={sp.returnCreated} returnError={sp.returnError} />

      {/* client header */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy text-white font-bold text-lg">
              {(profile?.full_name ?? "?")[0].toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-navy">{profile?.full_name ?? "Unknown Client"}</h1>
              <div className="flex flex-wrap gap-3 mt-1 text-sm text-muted-foreground">
                {client.entity_type && (
                  <span className="flex items-center gap-1 capitalize">
                    {client.entity_type === "individual" ? <User className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                    {client.entity_type}
                  </span>
                )}
                {client.entity_name && <span>{client.entity_name}</span>}
                {profile?.phone && <span>{profile.phone}</span>}
                {client.primary_state && (
                  <span className="flex items-center gap-1">
                    <span className="text-xs bg-muted px-1.5 py-0.5 rounded">{client.primary_state}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>{documents.length} document{documents.length !== 1 ? "s" : ""}</p>
            <p>{returns.length} return{returns.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </div>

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

      {/* documents */}
      <section>
        <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" /> Uploaded Documents
        </h2>
        {documents.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
            <AlertCircle className="w-6 h-6 text-amber-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-foreground">No documents uploaded yet</p>
            <p className="text-xs text-muted-foreground mt-1">Client has not submitted any files.</p>
          </div>
        ) : (
          <div className="rounded-xl border bg-white shadow-sm divide-y">
            {documents.map((doc) => {
              const badge = SCAN_LABELS[doc.scan_status] ?? SCAN_LABELS.pending
              return (
                <div key={doc.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{doc.file_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(doc.file_size)} · {new Date(doc.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge.color}`}>{badge.label}</span>
                    <form action={updateDocumentScanStatus} className="flex items-center gap-1">
                      <input type="hidden" name="documentId" value={doc.id} />
                      <input type="hidden" name="clientId" value={clientId} />
                      <label className="sr-only" htmlFor={`scan-${doc.id}`}>
                        Scan status
                      </label>
                      <select
                        id={`scan-${doc.id}`}
                        name="scanStatus"
                        defaultValue={doc.scan_status}
                        onChange={(e) => (e.target.form as HTMLFormElement).requestSubmit()}
                        className="rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium"
                      >
                        <option value="pending">Processing</option>
                        <option value="clean">Received</option>
                        <option value="flagged">Review needed</option>
                      </select>
                    </form>
                    <form action={assignDocumentToReturn} className="flex flex-wrap items-center gap-1">
                      <input type="hidden" name="documentId" value={doc.id} />
                      <input type="hidden" name="clientId" value={clientId} />
                      <select
                        name="taxReturnId"
                        defaultValue={doc.tax_return_id ?? ""}
                        className="max-w-[200px] rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium"
                        aria-label="Link to return"
                      >
                        <option value="">Unassigned</option>
                        {returns.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.tax_year} · {SERVICE_LABELS[r.service_type] ?? r.service_type}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-foreground hover:border-gold"
                      >
                        Link
                      </button>
                    </form>
                    <DocumentDownloadButton documentId={doc.id} clientId={clientId} fileName={doc.file_name} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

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
          <Bot className="w-4 h-4 text-muted-foreground" /> Agent Dock
        </h2>
        <div className="rounded-xl border bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">Prepare and deploy automation run</p>
              <p className="text-xs text-muted-foreground mt-1">
                Configure goals, then deploy. Agent output remains internal until approved.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-pale px-2.5 py-1 text-[11px] font-semibold text-navy">
              <Sparkles className="w-3 h-3" /> Human review required
            </span>
          </div>

          <form action={queueAgentRun} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="clientId" value={clientId} />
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
                Deploy Agent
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
    </div>
  )
}
