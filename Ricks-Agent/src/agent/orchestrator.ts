import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload } from "../types/agent-run.js"

/**
 * Future home of the LLM tool loop (model + `toolRegistry` + Supabase tools).
 * `processAgentRun` should delegate here once providers are wired.
 */
export async function runAgentOrchestration(
  _supabase: SupabaseClient,
  _clientId: string,
  _taxReturnId: string | null,
  _input: AgentRunInputPayload
): Promise<Record<string, unknown>> {
  return {}
}
