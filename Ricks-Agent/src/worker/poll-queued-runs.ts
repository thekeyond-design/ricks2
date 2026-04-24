import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, AgentRunRow } from "../types/agent-run.js"
import { processAgentRun } from "../jobs/process-agent-run.js"

export async function claimAndProcessBatch(
  supabase: SupabaseClient,
  batchSize: number
): Promise<number> {
  const { data: rows, error } = await supabase
    .from("agent_runs")
    .select("id, client_id, tax_return_id, input_payload, status")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(batchSize)

  if (error) throw new Error(error.message)
  const runs = (rows ?? []) as Pick<AgentRunRow, "id" | "client_id" | "tax_return_id" | "input_payload">[]

  for (const run of runs) {
    const input = run.input_payload as AgentRunInputPayload
    await processAgentRun(supabase, run.id, run.client_id, run.tax_return_id, input)
  }

  return runs.length
}

export async function runWorkerLoop(
  supabase: SupabaseClient,
  pollMs: number,
  batchSize: number,
  signal: AbortSignal
): Promise<void> {
  while (!signal.aborted) {
    const n = await claimAndProcessBatch(supabase, batchSize)
    const wait = n === 0 ? pollMs : Math.min(pollMs, 500)
    await new Promise((r) => setTimeout(r, wait))
  }
}
