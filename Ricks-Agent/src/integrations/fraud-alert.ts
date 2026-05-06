import type { Env } from "../config/env.js"
import type { AgentKind } from "../types/agent-run.js"
import type { ValidationResult } from "../validation/input-validator.js"
import { triggerN8nWebhook } from "./n8n.js"

export interface FraudAlertPayload {
  runId: string
  clientId: string
  agentKind: AgentKind
  result: ValidationResult
  alertEmail: string
  detectedAt: string
}

/**
 * Fire a fraud alert to n8n and log to console.
 *
 * n8n receives the full payload at /webhook/fraud-alert and is responsible
 * for routing the notification (email, Slack, SMS, etc).
 *
 * This is intentionally fire-and-forget — the run is already blocked before
 * this function is called. A failure here does NOT unblock the run.
 */
export async function sendFraudAlert(
  env: Env,
  opts: {
    runId: string
    clientId: string
    agentKind: AgentKind
    result: ValidationResult
  }
): Promise<void> {
  const payload: FraudAlertPayload = {
    runId: opts.runId,
    clientId: opts.clientId,
    agentKind: opts.agentKind,
    result: opts.result,
    alertEmail: env.FRAUD_ALERT_EMAIL,
    detectedAt: new Date().toISOString(),
  }

  // Always log to console so Railway logs capture it regardless of n8n status
  console.error(
    `[FRAUD ALERT] Run ${opts.runId} BLOCKED — client ${opts.clientId} — signals: ${opts.result.signals.join(", ")}`
  )
  console.error(`[FRAUD ALERT] Reasons: ${opts.result.reasons.join(" | ")}`)

  await triggerN8nWebhook(env, "/webhook/fraud-alert", payload)
}
