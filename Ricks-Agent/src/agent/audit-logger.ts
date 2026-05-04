import type { SupabaseClient } from "@supabase/supabase-js"

/**
 * Append an immutable event to agent_audit_events.
 * Best-effort — never throws; logs to stderr on failure to avoid killing the run.
 */
export async function logAgentEvent(
  supabase: SupabaseClient,
  agentRunId: string,
  eventType: string,
  details: Record<string, unknown> = {}
): Promise<void> {
  const { error } = await supabase.from("agent_audit_events").insert({
    agent_run_id: agentRunId,
    event_type: eventType,
    details,
  })
  if (error) {
    console.error(`[audit-logger] Failed to log event "${eventType}" for run ${agentRunId}: ${error.message}`)
  }
}
