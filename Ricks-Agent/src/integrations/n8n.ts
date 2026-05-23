import type { Env } from "../config/env.js"
import type { AgentKind } from "../types/agent-run.js"

/**
 * Post-processing notifications to n8n.
 * These are fire-and-forget events triggered AFTER a run completes.
 * NOT used for hourly external API polling.
 */

export interface AgentRunCompletedEvent {
  runId: string
  clientId: string
  agentKind: AgentKind
  /** completed/failed = normal outcome; paused = needs staff review; blocked = fraud hard stop */
  status: "completed" | "failed" | "paused" | "blocked"
  exportArtifactIds?: string[]
  flaggedCount?: number
  reviewerFlags?: string[]
  errorMessage?: string
}

/**
 * Notify n8n that an agent run finished and export artifacts are ready.
 * n8n can route this to email/SMS/staff notification workflows.
 * No-ops silently if N8N_API_URL is not configured.
 */
export async function notifyAgentRunCompleted(
  env: Env,
  event: AgentRunCompletedEvent
): Promise<void> {
  if (!env.N8N_API_URL) return

  const webhookPath =
    event.agentKind === "bookkeeping"
      ? "/webhook/bookkeeping-run-completed"
      : event.agentKind === "advisory"
      ? "/webhook/tax-advisory-run-completed"
      : "/webhook/tax-run-completed"

  await triggerN8nWebhook(env, webhookPath, event)
}

/**
 * Core webhook caller — handles auth and error suppression.
 */
export async function triggerN8nWebhook(env: Env, path: string, payload: unknown): Promise<void> {
  if (!env.N8N_API_URL) return

  const url = `${env.N8N_API_URL.replace(/\/$/, "")}${path}`

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" }
    if (env.N8N_API_KEY) headers["X-N8N-API-KEY"] = env.N8N_API_KEY

    const resp = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    })

    if (!resp.ok) {
      console.warn(`[n8n] Webhook ${path} returned ${resp.status}`)
    }
  } catch (err) {
    // n8n is non-critical — log and continue
    console.warn(`[n8n] Webhook ${path} failed: ${String(err)}`)
  }
}
