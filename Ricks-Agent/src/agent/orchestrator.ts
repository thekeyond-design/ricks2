import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, AgentRunOutputPayload, AgentKind } from "../types/agent-run.js"
import type { Env } from "../config/env.js"
import { runBookkeepingAgentRun } from "../agents/bookkeeping/run.js"
import { runTaxAgentRun } from "../agents/tax/run.js"
import { runTaxAdvisoryAgentRun } from "../agents/tax-advisory/run.js"

/**
 * Main orchestrator — routes to the correct agent based on agentKind.
 * Returns a typed output payload ready to be written to agent_runs.output_payload.
 */
export async function runAgentOrchestration(
  supabase: SupabaseClient,
  env: Env,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  input: AgentRunInputPayload
): Promise<AgentRunOutputPayload> {
  const kind: AgentKind =
    input.agentKind === "bookkeeping"
      ? "bookkeeping"
      : input.agentKind === "advisory"
      ? "advisory"
      : "tax"

  if (kind === "bookkeeping") return runBookkeepingAgentRun(supabase, env, runId, clientId, taxReturnId, input)
  if (kind === "advisory") return runTaxAdvisoryAgentRun(supabase, env, runId, clientId, taxReturnId, input)
  return runTaxAgentRun(supabase, env, runId, clientId, taxReturnId, input)
}
