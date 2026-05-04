import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, AgentKind } from "../types/agent-run.js"
import type { Env } from "../config/env.js"
import { runAgentOrchestration } from "../agent/orchestrator.js"
import { notifyAgentRunCompleted } from "../integrations/n8n.js"

/**
 * Executes one agent run by routing to the correct agent (bookkeeping or tax).
 * Status transitions must remain compatible with the Next.js admin UI.
 */
export async function processAgentRun(
  supabase: SupabaseClient,
  env: Env,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  input: AgentRunInputPayload
): Promise<void> {
  const agentKind: AgentKind = input.agentKind === "bookkeeping" ? "bookkeeping" : "tax"

  await supabase.from("agent_runs").update({ status: "running" }).eq("id", runId)

  try {
    const output = await runAgentOrchestration(supabase, env, runId, clientId, taxReturnId, input)

    const outputRecord = output as unknown as Record<string, unknown>

    await supabase
      .from("agent_runs")
      .update({
        status: "completed",
        output_payload: outputRecord,
        error_message: null,
      })
      .eq("id", runId)

    const exportIds = Array.isArray(outputRecord.export_artifact_ids)
      ? (outputRecord.export_artifact_ids as string[])
      : []

    const reviewerFlags = Array.isArray(outputRecord.reviewer_flags)
      ? (outputRecord.reviewer_flags as string[])
      : []

    await notifyAgentRunCompleted(env, {
      runId,
      clientId,
      agentKind,
      status: "completed",
      exportArtifactIds: exportIds,
      reviewerFlags,
    })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    await supabase
      .from("agent_runs")
      .update({
        status: "failed",
        error_message: message,
      })
      .eq("id", runId)

    await notifyAgentRunCompleted(env, {
      runId,
      clientId,
      agentKind,
      status: "failed",
      errorMessage: message,
    })
  }
}
