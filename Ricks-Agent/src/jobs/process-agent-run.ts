import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, AgentKind } from "../types/agent-run.js"
import type { Env } from "../config/env.js"
import { runAgentOrchestration } from "../agent/orchestrator.js"
import { notifyAgentRunCompleted } from "../integrations/n8n.js"
import { sendFraudAlert } from "../integrations/fraud-alert.js"
import { SkewedInputError, FraudDetectedError } from "../validation/input-validator.js"

/**
 * Executes one agent run by routing to the correct agent (bookkeeping or tax).
 *
 * Status transitions:
 *   queued → running → completed   (normal success)
 *   queued → running → paused      (skewed input gate fired — staff review required)
 *   queued → running → blocked     (fraud gate fired — hard stop, alert sent)
 *   queued → running → failed      (unexpected runtime error)
 */
export async function processAgentRun(
  supabase: SupabaseClient,
  env: Env,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  input: AgentRunInputPayload
): Promise<void> {
  const agentKind: AgentKind =
    input.agentKind === "bookkeeping"
      ? "bookkeeping"
      : input.agentKind === "advisory"
      ? "advisory"
      : "tax"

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
        validation_result: null,
      })
      .eq("id", runId)

    const exportIds = Array.isArray(outputRecord.export_artifact_ids)
      ? (outputRecord.export_artifact_ids as string[])
      : []

    const reviewerFlags = resolveReviewerFlags(outputRecord, agentKind)

    await notifyAgentRunCompleted(env, {
      runId,
      clientId,
      agentKind,
      status: "completed",
      exportArtifactIds: exportIds,
      reviewerFlags,
    })
  } catch (e) {
    // ── SKEWED INPUT: pause and notify staff ────────────────────────────────
    if (e instanceof SkewedInputError) {
      console.warn(`[input-gate] Run ${runId} PAUSED — skewed input: ${e.result.signals.join(", ")}`)

      await supabase
        .from("agent_runs")
        .update({
          status: "paused",
          error_message: "Input quality check failed — run paused for staff review",
          validation_result: e.result as unknown as Record<string, unknown>,
        })
        .eq("id", runId)

      await notifyAgentRunCompleted(env, {
        runId,
        clientId,
        agentKind,
        status: "paused",
        reviewerFlags: e.result.reasons,
      })
      return
    }

    // ── FRAUD DETECTED: hard stop, alert, write permanent flag ──────────────
    if (e instanceof FraudDetectedError) {
      console.error(`[fraud-gate] Run ${runId} BLOCKED — fraud signals: ${e.result.signals.join(", ")}`)

      await supabase
        .from("agent_runs")
        .update({
          status: "blocked",
          error_message: "Fraud signals detected — run permanently blocked",
          validation_result: e.result as unknown as Record<string, unknown>,
        })
        .eq("id", runId)

      // Write a permanent flag to the client record (survives run deletion)
      await supabase.from("client_flags").insert({
        client_id: clientId,
        agent_run_id: runId,
        flag_type: "fraud_detected",
        severity: "critical",
        signals: e.result.signals as unknown as Record<string, unknown>,
        reasons: e.result.reasons as unknown as Record<string, unknown>,
      })

      await sendFraudAlert(env, { runId, clientId, agentKind, result: e.result })
      return
    }

    // ── UNEXPECTED ERROR: mark failed ────────────────────────────────────────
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

function resolveReviewerFlags(
  outputRecord: Record<string, unknown>,
  agentKind: AgentKind
): string[] {
  if (Array.isArray(outputRecord.reviewer_flags)) {
    return (outputRecord.reviewer_flags as unknown[]).filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    )
  }
  if (agentKind === "advisory" && Array.isArray(outputRecord.risk_flags)) {
    return (outputRecord.risk_flags as unknown[]).filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    )
  }
  return []
}
