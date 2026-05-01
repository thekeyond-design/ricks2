import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import type { AgentRunStatus } from "@/types/database"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { staffAdminPage } from "@/lib/staff-console-path"
import { Bot, CheckCircle2, Clock3 } from "lucide-react"

export const metadata = { title: "Agents | Staff Dashboard" }

const STATUS_LABELS: Record<AgentRunStatus, string> = {
  draft: "Draft",
  queued: "Queued",
  running: "Running",
  completed: "Completed",
  failed: "Failed",
  approved: "Approved",
  rejected: "Rejected",
}

export default async function AdminAgentsPage() {
  const supabase = await createClient()

  const { data } = await supabase
    .from("agent_runs")
    .select("id, client_id, status, input_payload, output_payload, error_message, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(60)

  const runs = (data ?? []) as {
    id: string
    client_id: string
    status: AgentRunStatus
    input_payload: Record<string, unknown>
    output_payload: Record<string, unknown> | null
    error_message: string | null
    created_at: string
    updated_at: string
  }[]

  const queuedOrRunning = runs.filter((r) => r.status === "queued" || r.status === "running").length
  const completed = runs.filter((r) => r.status === "completed").length
  const approved = runs.filter((r) => r.status === "approved").length

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Agent Operations"
        description="Track runs, review outputs on each client folder, and approve client-safe messages when ready."
        badge="Automation Control"
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard icon={Clock3} label="Queued or running" value={queuedOrRunning} />
        <AdminStatCard icon={Bot} label="Completed pending review" value={completed} />
        <AdminStatCard icon={CheckCircle2} label="Approved runs" value={approved} />
      </section>

      <section className="rounded-2xl border bg-white shadow-sm divide-y">
        {runs.length === 0 ? (
          <p className="px-4 py-8 text-sm text-muted-foreground">No agent runs yet.</p>
        ) : (
          runs.map((run) => {
            const input = run.input_payload ?? {}
            const output = run.output_payload ?? null
            const goal = typeof input.taskGoal === "string" ? input.taskGoal : "Agent run"
            const summary = typeof output?.summary === "string" ? output.summary : null
            const snap = output?.intake_snapshot as { documentCount?: number } | undefined
            const rejectReason = typeof output?.rejection_reason === "string" ? output.rejection_reason : null

            return (
              <div key={run.id} className="px-4 py-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-semibold text-foreground">{goal}</p>
                  <p className="text-xs text-muted-foreground">
                    {STATUS_LABELS[run.status]} · Created{" "}
                    {new Date(run.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    {run.updated_at !== run.created_at ? (
                      <>
                        {" "}
                        · Last update{" "}
                        {new Date(run.updated_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </>
                    ) : null}
                  </p>
                  {snap && typeof snap.documentCount === "number" ? (
                    <p className="text-[11px] text-muted-foreground">Documents on file at run: {snap.documentCount}</p>
                  ) : null}
                  {summary ? <p className="text-xs text-foreground line-clamp-3">{summary}</p> : null}
                  {run.error_message ? (
                    <p className="text-xs text-red-700 bg-red-50 rounded-md px-2 py-1">{run.error_message}</p>
                  ) : null}
                  {run.status === "rejected" && rejectReason ? (
                    <p className="text-xs text-amber-900 bg-amber-50 rounded-md px-2 py-1">Rejected: {rejectReason}</p>
                  ) : null}
                </div>
                <Link
                  href={staffAdminPage(`/clients/${run.client_id}`)}
                  className="shrink-0 self-start rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-gold hover:text-gold transition-colors"
                >
                  Open client
                </Link>
              </div>
            )
          })
        )}
      </section>
    </div>
  )
}
