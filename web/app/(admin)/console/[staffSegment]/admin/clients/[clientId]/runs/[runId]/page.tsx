import Link from "next/link"
import { notFound } from "next/navigation"
import { createAdminClient } from "@/lib/supabase/admin"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"
import { buildAgentRunSteps } from "@/lib/agent-run-steps"
import { AgentRunStepper } from "@/components/admin/agent-run-stepper"
import { AgentLogicTerminal } from "@/components/admin/agent-logic-terminal"
import { ArrowLeft } from "lucide-react"
import type { AgentRun } from "@/types/database"

export const metadata = { title: "Agent run | Client folder" }

export default async function AgentRunDetailPage({
  params,
}: {
  params: Promise<{ clientId: string; runId: string }>
}) {
  const { clientId, runId } = await params
  const supabase = createAdminClient()
  const adminBase = getStaffAdminBasePath()

  const { data: runRow, error } = await supabase
    .from("agent_runs")
    .select("id, client_id, status, input_payload, output_payload, error_message, created_at, updated_at")
    .eq("id", runId)
    .eq("client_id", clientId)
    .maybeSingle()

  if (error || !runRow) notFound()

  const run = runRow as Pick<
    AgentRun,
    "id" | "client_id" | "status" | "input_payload" | "output_payload" | "error_message" | "created_at" | "updated_at"
  >

  const output = (run.output_payload ?? null) as Record<string, unknown> | null
  const rejectReason =
    typeof output?.rejection_reason === "string" ? (output.rejection_reason as string) : null

  const steps = buildAgentRunSteps(output, run.error_message, rejectReason)

  const input = (run.input_payload ?? null) as Record<string, unknown> | null
  const goal = typeof input?.taskGoal === "string" ? input.taskGoal : "Agent run"

  const logicRuns = [
    {
      id: run.id,
      created_at: run.created_at,
      status: run.status,
      input_payload: input,
      output_payload: output,
      error_message: run.error_message,
    },
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link
          href={`${adminBase}/clients/${clientId}`}
          className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to folder
        </Link>
      </div>

      <header className="border-b border-[#E5E7EB] pb-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Timeline of thought</p>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">{goal}</h1>
        <p className="mt-1 text-xs tabular-nums text-slate-500">
          {run.status} · Created {new Date(run.created_at).toLocaleString("en-US")}
          {run.updated_at !== run.created_at ? (
            <> · Updated {new Date(run.updated_at).toLocaleString("en-US")}</>
          ) : null}
        </p>
      </header>

      <section className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Steps</h2>
        <p className="mt-1 text-xs text-slate-500">
          Derived from run output and review state. Open Agent logic below for the full raw payload.
        </p>
        <div className="mt-4">
          <AgentRunStepper steps={steps} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">Agent logic (raw)</h2>
        <AgentLogicTerminal runs={logicRuns} />
      </section>
    </div>
  )
}
