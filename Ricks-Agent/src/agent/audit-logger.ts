import { createHash } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"

/**
 * Append an immutable event to agent_audit_events with tamper-evident hash chain.
 * Best-effort — never throws; logs to stderr on failure to avoid killing the run.
 */
export async function logAgentEvent(
  supabase: SupabaseClient,
  agentRunId: string,
  eventType: string,
  details: Record<string, unknown> = {}
): Promise<void> {
  const createdAt = new Date().toISOString()

  let previousEventHash: string | null = null
  try {
    const { data: lastRow, error: selErr } = await supabase
      .from("agent_audit_events")
      .select("event_hash")
      .eq("agent_run_id", agentRunId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!selErr && lastRow && typeof (lastRow as { event_hash?: string }).event_hash === "string") {
      previousEventHash = (lastRow as { event_hash: string }).event_hash
    }
  } catch {
    previousEventHash = null
  }

  const canonical = JSON.stringify({
    agent_run_id: agentRunId,
    event_type: eventType,
    details,
    created_at: createdAt,
    previous_event_hash: previousEventHash,
  })
  const eventHash = createHash("sha256").update(canonical, "utf8").digest("hex")

  const row: Record<string, unknown> = {
    agent_run_id: agentRunId,
    event_type: eventType,
    details,
    created_at: createdAt,
    event_hash: eventHash,
    previous_event_hash: previousEventHash,
  }

  const { error } = await supabase.from("agent_audit_events").insert(row as never)
  if (error) {
    // Retry without chain columns if migration not applied
    if (error.message.includes("event_hash") || error.message.includes("column")) {
      const { error: e2 } = await supabase.from("agent_audit_events").insert({
        agent_run_id: agentRunId,
        event_type: eventType,
        details,
      })
      if (e2) {
        console.error(`[audit-logger] Failed to log event "${eventType}" for run ${agentRunId}: ${e2.message}`)
      }
      return
    }
    console.error(`[audit-logger] Failed to log event "${eventType}" for run ${agentRunId}: ${error.message}`)
  }
}
