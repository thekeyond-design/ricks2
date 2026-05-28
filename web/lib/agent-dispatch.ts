import { createHmac } from "node:crypto"

function agentWebhookConfig(): { baseUrl: string; secret: string } | null {
  const baseUrl = process.env.RICKS_AGENT_URL?.trim().replace(/\/$/, "")
  if (!baseUrl) return null
  return {
    baseUrl,
    secret: process.env.AGENT_WEBHOOK_SECRET?.trim() ?? "",
  }
}

/**
 * Push a queued run to the Ricks-Agent HTTP webhook (Railway AGENT_MODE=http).
 * When unset, the worker poll loop on Railway still picks up queued rows.
 */
export async function dispatchAgentRun(runId: string): Promise<void> {
  const cfg = agentWebhookConfig()
  if (!cfg) return

  const body = JSON.stringify({ runId })
  const headers: Record<string, string> = { "Content-Type": "application/json" }

  if (cfg.secret) {
    const timestamp = String(Date.now())
    const signature = createHmac("sha256", cfg.secret).update(`${timestamp}.${body}`, "utf8").digest("hex")
    headers["x-agent-timestamp"] = timestamp
    headers["x-agent-signature"] = `sha256=${signature}`
  }

  try {
    const res = await fetch(`${cfg.baseUrl}/v1/run`, {
      method: "POST",
      headers,
      body,
    })
    if (!res.ok) {
      console.warn(`[agent-dispatch] Run ${runId} webhook returned ${res.status}`)
    }
  } catch (err) {
    console.warn(`[agent-dispatch] Run ${runId} webhook failed:`, err)
  }
}
