import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

type ClientSupabase = SupabaseClient<Database>

export type ClientApprovedUpdate = {
  runId: string
  approvedAt: string
  message: string
  steps: string[]
}

export type ClientApprovedArtifact = {
  id: string
  file_name: string
  format: string
  created_at: string
}

function safeMessageFromOutput(output: Record<string, unknown> | null): string | null {
  if (!output) return null
  const published =
    typeof output.published_client_message === "string" ? output.published_client_message.trim() : ""
  const summary = typeof output.summary === "string" ? output.summary.trim() : ""
  const text = published || summary
  return text.length > 0 ? text : null
}

function safeStepsFromOutput(output: Record<string, unknown> | null): string[] {
  if (!output) return []
  if (!Array.isArray(output.recommended_next_steps)) return []
  return (output.recommended_next_steps as unknown[])
    .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    .map((s) => s.trim())
    .slice(0, 6)
}

/** Latest staff-approved co-pilot update visible to the client (RLS: approved runs only). */
export async function fetchLatestApprovedAgentUpdate(
  supabase: ClientSupabase,
  clientId: string
): Promise<ClientApprovedUpdate | null> {
  const { data } = await supabase
    .from("agent_runs")
    .select("id, output_payload, updated_at")
    .eq("client_id", clientId)
    .eq("status", "approved")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const row = data as { id: string; output_payload: Record<string, unknown> | null; updated_at: string } | null
  if (!row) return null

  const message = safeMessageFromOutput(row.output_payload)
  if (!message) return null

  return {
    runId: row.id,
    approvedAt: row.updated_at,
    message,
    steps: safeStepsFromOutput(row.output_payload),
  }
}

/** Export artifacts tied to the latest approved run (requires RLS policy). */
export async function fetchApprovedArtifactsForRun(
  supabase: ClientSupabase,
  clientId: string,
  agentRunId: string
): Promise<ClientApprovedArtifact[]> {
  const { data } = await supabase
    .from("export_artifacts")
    .select("id, file_name, format, created_at")
    .eq("client_id", clientId)
    .eq("agent_run_id", agentRunId)
    .order("created_at", { ascending: false })

  return (data ?? []) as ClientApprovedArtifact[]
}
