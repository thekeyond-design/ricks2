import Link from "next/link"
import { createAdminClient } from "@/lib/supabase/admin"
import type { AgentRunStatus } from "@/types/database"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { staffAdminPage } from "@/lib/staff-console-path"
import { Bot, CheckCircle2, Clock3, ArrowUpRight } from "lucide-react"
import { EmptyWorkspaceState } from "@/components/admin/empty-workspace-state"
import { cn } from "@/lib/utils"
import { ActorAvatar, StatusDotLabel, Tabular } from "@/components/admin/table-ui"
import { createTestAreaClient, queueQuickAgentRun, uploadTestAreaDocument } from "./actions"

export const metadata = { title: "Agents | Staff Dashboard" }

const STATUS_LABELS: Record<AgentRunStatus, string> = {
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

function agentStatusLook(status: AgentRunStatus) {
  const map: Record<AgentRunStatus, { dot: string; soft: string; text: string }> = {
    draft:     { dot: "bg-slate-400",    soft: "bg-slate-500/10",    text: "text-slate-800" },
    queued:    { dot: "bg-amber-500",    soft: "bg-amber-500/12",    text: "text-amber-950/90" },
    running:   { dot: "bg-emerald-500",  soft: "bg-emerald-600/10",  text: "text-emerald-950/90" },
    paused:    { dot: "bg-indigo-500",   soft: "bg-indigo-500/12",   text: "text-indigo-950/90" },
    blocked:   { dot: "bg-orange-600",   soft: "bg-orange-500/12",   text: "text-orange-950/90" },
    completed: { dot: "bg-sky-600",      soft: "bg-sky-600/10",      text: "text-sky-950/90" },
    failed:    { dot: "bg-rose-600",     soft: "bg-rose-500/12",     text: "text-rose-950/90" },
    approved:  { dot: "bg-emerald-600",  soft: "bg-emerald-600/10",  text: "text-emerald-950/90" },
    rejected:  { dot: "bg-amber-700",    soft: "bg-amber-500/12",    text: "text-amber-950/90" },
  }
  return map[status]
}

export default async function AdminAgentsPage() {
  const supabase = createAdminClient()

  const [runsData, clientsData, profilesData] = await Promise.all([
    supabase
      .from("agent_runs")
      .select("id, client_id, status, input_payload, output_payload, error_message, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("clients").select("id, profile_id, entity_name, entity_type").order("created_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("id, full_name"),
  ])

  const runs = (runsData.data ?? []) as {
    id: string
    client_id: string
    status: AgentRunStatus
    input_payload: Record<string, unknown>
    output_payload: Record<string, unknown> | null
    error_message: string | null
    created_at: string
    updated_at: string
  }[]
  const clients = (clientsData.data ?? []) as {
    id: string
    profile_id: string
    entity_name: string | null
    entity_type: string | null
  }[]
  const profiles = (profilesData.data ?? []) as { id: string; full_name: string | null }[]
  const nameByProfile = Object.fromEntries(profiles.map((p) => [p.id, p.full_name?.trim() || "Client"]))
  const testClients = clients.filter((client) => client.entity_type === "test_client")

  const queued = runs.filter((r) => r.status === "queued").length
  const running = runs.filter((r) => r.status === "running").length
  const queuedOrRunning = queued + running
  const completed = runs.filter((r) => r.status === "completed").length
  const approved = runs.filter((r) => r.status === "approved").length

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Agent Operations"
        description="Launch a run in one click, then track co-pilot runs and approvals."
        badge="Co-Pilot Control"
      />

      <section className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Quick Run</p>
        <form className="mt-3 grid gap-3 md:grid-cols-[minmax(16rem,1fr)_auto_auto_auto]">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700">Client</span>
            <select
              name="clientId"
              required
              defaultValue={clients[0]?.id ?? ""}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {(nameByProfile[c.profile_id] ?? "Client")} {c.entity_name ? `· ${c.entity_name}` : ""}
                </option>
              ))}
            </select>
          </label>
          <button
            formAction={queueQuickAgentRun}
            type="submit"
            name="mode"
            value="tax"
            disabled={clients.length === 0}
            className="h-10 self-end rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54]"
          >
            Run Tax Agent
          </button>
          <button
            formAction={queueQuickAgentRun}
            type="submit"
            name="mode"
            value="bookkeeping"
            disabled={clients.length === 0}
            className="h-10 self-end rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54]"
          >
            Run Bookkeeping Agent
          </button>
          <button
            formAction={queueQuickAgentRun}
            type="submit"
            name="mode"
            value="advisory"
            disabled={clients.length === 0}
            className="h-10 self-end rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54]"
          >
            Run Advisory Agent
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Test Area</p>
            <p className="mt-1 text-xs text-slate-600">
              Create sample clients, upload test documents, and run existing agent modes without touching production folders.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">
            Test clients: {testClients.length}
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <form action={createTestAreaClient} className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs font-semibold text-slate-700">Create test client</p>
            <div className="mt-2 space-y-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Full name</span>
                <input
                  type="text"
                  name="fullName"
                  placeholder="John Doe"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Email (optional)</span>
                <input
                  type="email"
                  name="email"
                  placeholder="john.doe@example.com"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Entity name (optional)</span>
                <input
                  type="text"
                  name="entityName"
                  placeholder="Doe Holdings LLC"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Primary filing state</span>
                <input
                  type="text"
                  name="primaryState"
                  defaultValue="NC"
                  maxLength={2}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm uppercase outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
                />
              </label>
            </div>
            <button
              type="submit"
              className="mt-3 h-10 w-full rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54]"
            >
              Create test client
            </button>
          </form>

          <form
            action={uploadTestAreaDocument}
            encType="multipart/form-data"
            className="rounded-lg border border-slate-200 p-3"
          >
            <p className="text-xs font-semibold text-slate-700">Upload test document</p>
            <div className="mt-2 space-y-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Test client</span>
                <select
                  name="clientId"
                  required
                  defaultValue={testClients[0]?.id ?? ""}
                  disabled={testClients.length === 0}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40 disabled:bg-slate-100"
                >
                  {testClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {(nameByProfile[client.profile_id] ?? "Client")} {client.entity_name ? `· ${client.entity_name}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Document file (max 15MB)</span>
                <input
                  type="file"
                  name="document"
                  required
                  disabled={testClients.length === 0}
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.xls,.xlsx"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-slate-700 disabled:bg-slate-100"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={testClients.length === 0}
              className="mt-3 h-10 w-full rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Upload test document
            </button>
          </form>

          <form className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs font-semibold text-slate-700">Run test client agent</p>
            <div className="mt-2 space-y-2">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">Test client</span>
                <select
                  name="clientId"
                  required
                  defaultValue={testClients[0]?.id ?? ""}
                  disabled={testClients.length === 0}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40 disabled:bg-slate-100"
                >
                  {testClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {(nameByProfile[client.profile_id] ?? "Client")} {client.entity_name ? `· ${client.entity_name}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-[11px] text-slate-500">Uses the same queue logic as Quick Run.</p>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <button
                formAction={queueQuickAgentRun}
                type="submit"
                name="mode"
                value="tax"
                disabled={testClients.length === 0}
                className="h-10 rounded-lg bg-[#1B3D72] px-3 text-xs font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Tax
              </button>
              <button
                formAction={queueQuickAgentRun}
                type="submit"
                name="mode"
                value="bookkeeping"
                disabled={testClients.length === 0}
                className="h-10 rounded-lg bg-[#1B3D72] px-3 text-xs font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Bookkeeping
              </button>
              <button
                formAction={queueQuickAgentRun}
                type="submit"
                name="mode"
                value="advisory"
                disabled={testClients.length === 0}
                className="h-10 rounded-lg bg-[#1B3D72] px-3 text-xs font-semibold text-white hover:bg-[#122B54] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Advisory
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <div className="mb-2 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <Clock3 className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Queued or running</p>
          </div>
          <div className="flex items-end gap-4">
            <p className="text-4xl font-semibold tabular-nums leading-none text-slate-800">{queuedOrRunning}</p>
            <div className="space-y-1.5 pb-0.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="relative inline-flex h-2.5 w-2.5">
                  <span className={cn("absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-55", queued > 0 ? "animate-ping" : "")} />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                </span>
                <span className="tabular-nums">Queued: {queued}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="relative inline-flex h-2.5 w-2.5">
                  <span className={cn("absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-55", running > 0 ? "animate-ping" : "")} />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                <span className="tabular-nums">Running: {running}</span>
              </div>
            </div>
          </div>
        </article>
        <AdminStatCard icon={Bot} label="Completed pending review" value={completed} />
        <AdminStatCard icon={CheckCircle2} label="Approved runs" value={approved} />
      </section>

      <section className="overflow-hidden rounded-xl border border-[#F3F4F6] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        {runs.length === 0 ? (
          <div className="px-4 py-6">
            <EmptyWorkspaceState
              icon={Bot}
              title="No agent runs yet"
              subtitle="Co-pilot handoff runs will appear here once client intake reaches a runnable stage."
            />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#F3F4F6] bg-slate-50/80">
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Task</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Timeline</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Run by</th>
                <th className="px-6 py-3 w-14" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => {
                const input = run.input_payload ?? {}
                const output = run.output_payload ?? null
                const goal = typeof input.taskGoal === "string" ? input.taskGoal : "Agent run"
                const summary = typeof output?.summary === "string" ? output.summary : null
                const snap = output?.intake_snapshot as { documentCount?: number } | undefined
                const rejectReason = typeof output?.rejection_reason === "string" ? output.rejection_reason : null
                const look = agentStatusLook(run.status)

                return (
                  <tr
                    key={run.id}
                    className="group border-b border-[#F3F4F6] transition-[background-color] duration-200 ease-in-out last:border-b-0 hover:bg-[#F9FAFB]"
                  >
                    <td className="px-6 py-5 align-top">
                      <p className="font-medium text-[#111827]">{goal}</p>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        Client folder ·{" "}
                        <Tabular className="text-[#6B7280]">{run.client_id.slice(0, 8)}…</Tabular>
                      </p>
                      {snap && typeof snap.documentCount === "number" ? (
                        <p className="mt-1 text-[11px] text-slate-500">
                          Documents at run: <Tabular>{snap.documentCount}</Tabular>
                        </p>
                      ) : null}
                      {summary ? <p className="mt-2 line-clamp-2 text-xs text-slate-700">{summary}</p> : null}
                      {(run.status === "queued" || run.status === "running") && !summary ? (
                        <div className="mt-3 max-w-sm space-y-2">
                          <div className="h-1 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                run.status === "running"
                                  ? "w-2/3 animate-pulse bg-emerald-400/70"
                                  : "w-1/4 bg-amber-400/70"
                              )}
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 w-3/4 rounded bg-slate-200/80" />
                            <div className="h-2 w-2/3 rounded bg-slate-200/70" />
                          </div>
                        </div>
                      ) : null}
                      {run.error_message ? (
                        <p className="mt-2 rounded-md bg-rose-500/10 px-2 py-1 text-xs text-rose-950/90">{run.error_message}</p>
                      ) : null}
                      {run.status === "rejected" && rejectReason ? (
                        <p className="mt-2 rounded-md bg-amber-500/10 px-2 py-1 text-xs text-amber-950/90">Rejected: {rejectReason}</p>
                      ) : null}
                    </td>
                    <td className="px-6 py-5 align-top">
                      <StatusDotLabel dotClassName={look.dot} softBgClassName={look.soft} className={look.text}>
                        {STATUS_LABELS[run.status]}
                      </StatusDotLabel>
                    </td>
                    <td className="px-6 py-5 align-top text-xs text-[#6B7280]">
                      <div className="space-y-1 tabular-nums">
                        <p>
                          Created{" "}
                          {new Date(run.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </p>
                        {run.updated_at !== run.created_at ? (
                          <p>
                            Updated{" "}
                            {new Date(run.updated_at).toLocaleString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-6 py-5 align-top">
                      <ActorAvatar variant="agent" label="Automation" />
                    </td>
                    <td className="px-6 py-5 align-top text-right">
                      <div className="flex justify-end gap-1 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 focus-within:opacity-100">
                        <Link
                          href={staffAdminPage(`/clients/${run.client_id}/runs/${run.id}`)}
                          title="Agent reasoning trail"
                          className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Bot className="h-4 w-4" aria-hidden />
                          <span className="sr-only">Agent reasoning</span>
                        </Link>
                        <Link
                          href={staffAdminPage(`/clients/${run.client_id}`)}
                          title="Open client folder"
                          className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <ArrowUpRight className="h-4 w-4" aria-hidden />
                          <span className="sr-only">Open client folder</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
