import Link from "next/link"
import { createAdminClient } from "@/lib/supabase/admin"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"
import { ClientTable, type ClientRow } from "@/components/admin/client-table"
import {
  Users,
  Clock,
  FileCheck,
  AlertCircle,
  ListOrdered,
  Bot,
  FileStack,
  Settings,
  Mail,
  LayoutDashboard,
  ArrowUpRight,
} from "lucide-react"
import type { AgentRunStatus, ReturnStatus } from "@/types/database"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { DashboardAccessRequestsCard } from "@/components/admin/dashboard-access-requests-card"

export const metadata = { title: "Staff Dashboard | Rick Accounting" }

export default async function AdminDashboardPage() {
  const supabase = createAdminClient()
  const adminBasePath = getStaffAdminBasePath()

  const [clientsRes, returnsRes, docsRes, msgsRes, recentRunsRes, recentDocsRes, accessRequestsRes] = await Promise.all([
    supabase.from("clients").select("id, profile_id, entity_name, entity_type"),
    supabase.from("tax_returns").select("id, client_id, tax_year, service_type, status, updated_at"),
    supabase.from("documents").select("id, client_id"),
    supabase.from("messages").select("id, client_id, read_at, sender_role").eq("sender_role", "client").is("read_at", null),
    supabase.from("agent_runs").select("id, client_id, status, created_at").order("created_at", { ascending: false }).limit(8),
    supabase.from("documents").select("id, client_id, file_name, created_at").order("created_at", { ascending: false }).limit(8),
    supabase.from("existing_customer_access_requests").select("id, status"),
  ])

  const clients   = (clientsRes.data  ?? []) as { id: string; profile_id: string; entity_name: string | null; entity_type: string | null }[]
  const returns   = (returnsRes.data  ?? []) as { id: string; client_id: string; tax_year: number; service_type: string; status: ReturnStatus; updated_at: string }[]
  const documents = (docsRes.data     ?? []) as { id: string; client_id: string }[]
  const messages  = (msgsRes.data     ?? []) as { id: string; client_id: string }[]
  const recentRuns = (recentRunsRes.data ?? []) as { id: string; client_id: string; status: AgentRunStatus; created_at: string }[]
  const recentDocs = (recentDocsRes.data ?? []) as { id: string; client_id: string; file_name: string; created_at: string }[]
  const accessRequests = (accessRequestsRes.data ?? []) as { id: string; status: string }[]
  const pendingAccessRequests = accessRequests.filter((r) => r.status === "pending").length
  const approvedAccessRequests = accessRequests.filter((r) => r.status === "approved").length

  // fetch profiles for all client profile_ids
  const profileIds = clients.map((c) => c.profile_id)
  const { data: profilesData } = profileIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", profileIds)
    : { data: [] }
  const profiles = (profilesData ?? []) as { id: string; full_name: string | null }[]

  const profileMap  = Object.fromEntries(profiles.map((p) => [p.id, p]))
  const docCounts   = documents.reduce<Record<string, number>>((acc, d) => { acc[d.client_id] = (acc[d.client_id] ?? 0) + 1; return acc }, {})
  const msgCounts   = messages.reduce<Record<string, number>>((acc, m) => { acc[m.client_id] = (acc[m.client_id] ?? 0) + 1; return acc }, {})
  const returnMap   = Object.fromEntries(returns.map((r) => [r.client_id, r]))

  const rowsAll: ClientRow[] = clients.map((client) => {
    const profile  = profileMap[client.profile_id]
    const ret      = returnMap[client.id] ?? null
    const docCount = docCounts[client.id] ?? 0
    const msgCount = msgCounts[client.id] ?? 0

    let flag: ClientRow["flag"] = null
    if (ret?.status === "missing_items")   flag = "missing_items"
    else if (ret?.status === "ready_to_sign") flag = "ready_to_sign"
    else if (ret && docCount === 0)        flag = "no_docs"

    return {
      clientId:    client.id,
      name:        profile?.full_name ?? "Unknown",
      entityType:  client.entity_type,
      serviceType: ret?.service_type ?? null,
      taxYear:     ret?.tax_year ?? null,
      returnId:    ret?.id ?? null,
      status:      ret?.status ?? null,
      docCount,
      msgCount,
      lastActivity: ret?.updated_at ?? null,
      flag,
    }
  })
  // Hide inert placeholder rows (no identity + no operational activity)
  // so dashboard counts and quick lists reflect real client folders.
  const rows = rowsAll.filter((row) => {
    const hasIdentity = row.name !== "Unknown" || Boolean(row.entityType)
    const hasActivity = Boolean(row.returnId) || row.docCount > 0 || row.msgCount > 0
    return hasIdentity || hasActivity
  })

  // summary stats
  const inReview    = returns.filter((r) => r.status === "in_review").length
  const needsAttn   = rows.filter((r) => r.flag === "no_docs" || r.flag === "missing_items").length
  const readyToSign = returns.filter((r) => r.status === "ready_to_sign").length

  const nameByClientId = Object.fromEntries(rows.map((r) => [r.clientId, r.name]))

  const FLAG_RANK: Record<NonNullable<ClientRow["flag"]>, number> = {
    missing_items: 0,
    no_docs: 1,
    ready_to_sign: 2,
  }
  const priorityRows = [...rows]
    .filter((r) => r.flag !== null || r.msgCount > 0)
    .sort((a, b) => {
      const ar = a.flag ? FLAG_RANK[a.flag] : 99
      const br = b.flag ? FLAG_RANK[b.flag] : 99
      if (ar !== br) return ar - br
      return b.msgCount - a.msgCount
    })
    .slice(0, 7)

  const runStatusLabel: Record<AgentRunStatus, string> = {
    draft: "Draft",
    queued: "Queued",
    running: "Running",
    paused: "Paused",
    blocked: "Blocked",
    completed: "Done",
    failed: "Failed",
    approved: "Approved",
    rejected: "Rejected",
  }

  const shortcuts: { href: string; label: string; sub: string; icon: typeof Users }[] = [
    { href: `${adminBasePath}/clients`, label: "Clients", sub: "Directory & profiles", icon: Users },
    { href: `${adminBasePath}/queue`, label: "Queue", sub: "Work order", icon: ListOrdered },
    { href: `${adminBasePath}/agents`, label: "Agents", sub: "Runs & handoff review", icon: Bot },
    { href: `${adminBasePath}/documents`, label: "Documents", sub: "All uploads", icon: FileStack },
    { href: `${adminBasePath}/access-invites`, label: "Invites", sub: "Existing clients", icon: Mail },
    { href: `${adminBasePath}/settings`, label: "Settings", sub: "Workspace", icon: Settings },
  ]

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Operations hub"
        description="Live client load, filing stages, and shortcuts into every workspace surface — nothing hidden behind empty chrome."
        badge="Overview"
        icon={LayoutDashboard}
      />
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <AdminStatCard icon={Users} label="Total clients" value={rows.length} />
        <AdminStatCard icon={Clock} label="In review" value={inReview} />
        <AdminStatCard icon={FileCheck} label="Ready to sign" value={readyToSign} />
        <AdminStatCard icon={AlertCircle} label="Needs attention" value={needsAttn} />
      </section>

      <DashboardAccessRequestsCard
        invitesPageHref={`${adminBasePath}/access-invites`}
        pendingCount={pendingAccessRequests}
        approvedCount={approvedAccessRequests}
      />

      <section className="rounded-xl border border-[#E8ECF2] bg-gradient-to-b from-white to-slate-50/80 p-4 shadow-[0_4px_24px_rgba(27,61,114,0.06)]">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Jump to</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="group flex items-start gap-3 rounded-lg border border-slate-200/90 bg-white px-3 py-3 shadow-sm transition hover:border-[#1B3D72]/25 hover:shadow-md"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1B3D72]/8 text-[#1B3D72]">
                <s.icon className="h-4 w-4" strokeWidth={1.5} />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                  {s.label}
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-70" />
                </span>
                <span className="block text-xs text-slate-500">{s.sub}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ClientTable rows={rows} adminBasePath={adminBasePath} />
        </div>
        <aside className="space-y-4">
          <section className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Priority follow-up</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">Flags and unread client messages bubble up first.</p>
            <ul className="mt-3 space-y-2">
              {priorityRows.length === 0 ? (
                <li className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">All clear — no open flags or unread threads.</li>
              ) : (
                priorityRows.map((r) => (
                  <li key={r.clientId}>
                    <Link
                      href={`${adminBasePath}/clients/${r.clientId}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs transition hover:border-slate-200 hover:bg-white"
                    >
                      <span className="min-w-0 truncate font-medium text-slate-800">{r.name}</span>
                      <span className="shrink-0 tabular-nums text-slate-500">
                        {r.flag === "missing_items"
                          ? "Missing"
                          : r.flag === "ready_to_sign"
                            ? "Sign"
                            : r.flag === "no_docs"
                              ? "No docs"
                              : r.msgCount > 0
                                ? `${r.msgCount} msg`
                                : "—"}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
            <Link
              href={`${adminBasePath}/queue`}
              className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 py-2 text-xs font-semibold text-[#1B3D72] hover:bg-slate-50"
            >
              Open full queue
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </section>

          <section className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recent agent runs</h2>
            <ul className="mt-3 space-y-2">
              {recentRuns.length === 0 ? (
                <li className="text-xs text-slate-500">No runs yet — kick one off from a client file.</li>
              ) : (
                recentRuns.map((run) => (
                  <li key={run.id}>
                    <Link
                      href={`${adminBasePath}/clients/${run.client_id}/runs/${run.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition hover:bg-slate-50"
                    >
                      <span className="min-w-0 truncate text-slate-800">{nameByClientId[run.client_id] ?? "Client"}</span>
                      <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {runStatusLabel[run.status]}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
            <Link href={`${adminBasePath}/agents`} className="mt-2 block text-center text-[11px] font-semibold text-[#1B3D72] hover:underline">
              All agents →
            </Link>
          </section>

          <section className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Latest uploads</h2>
            <ul className="mt-3 space-y-2">
              {recentDocs.length === 0 ? (
                <li className="text-xs text-slate-500">No documents in the vault yet.</li>
              ) : (
                recentDocs.map((d) => (
                  <li key={d.id} className="flex items-start justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate text-slate-800" title={d.file_name}>
                      {d.file_name}
                    </span>
                    <Link
                      href={`${adminBasePath}/clients/${d.client_id}`}
                      className="shrink-0 text-[10px] font-semibold text-[#1B3D72] hover:underline"
                    >
                      Open
                    </Link>
                  </li>
                ))
              )}
            </ul>
            <Link href={`${adminBasePath}/documents`} className="mt-2 block text-center text-[11px] font-semibold text-[#1B3D72] hover:underline">
              Document center →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
