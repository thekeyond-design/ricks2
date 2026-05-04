import http from "node:http"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Env } from "../config/env.js"
import { processAgentRun } from "../jobs/process-agent-run.js"
import type { AgentRunInputPayload, AgentKind } from "../types/agent-run.js"

/** Minimal webhook server stub: secure and extend for Supabase Edge / queue integration. */
export function startHttpServer(env: Env, supabase: SupabaseClient): http.Server {
  const server = http.createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" })
      res.end(JSON.stringify({ ok: true }))
      return
    }

    if (req.method !== "POST" || req.url !== "/v1/run") {
      res.writeHead(404)
      res.end()
      return
    }

    if (env.AGENT_WEBHOOK_SECRET) {
      const token = req.headers["x-agent-secret"]
      if (token !== env.AGENT_WEBHOOK_SECRET) {
        res.writeHead(401)
        res.end()
        return
      }
    }

    const chunks: Buffer[] = []
    for await (const c of req) chunks.push(c as Buffer)
    let body: { runId?: string }
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"))
    } catch {
      res.writeHead(400)
      res.end()
      return
    }

    const runId = body.runId
    if (!runId) {
      res.writeHead(400)
      res.end(JSON.stringify({ error: "runId required" }))
      return
    }

    const { data: run, error } = await supabase
      .from("agent_runs")
      .select("id, client_id, tax_return_id, input_payload, status, agent_kind")
      .eq("id", runId)
      .maybeSingle()

    if (error || !run) {
      res.writeHead(404)
      res.end(JSON.stringify({ error: "run not found" }))
      return
    }

    const r = run as {
      id: string
      client_id: string
      tax_return_id: string | null
      input_payload: AgentRunInputPayload & Record<string, unknown>
      agent_kind: AgentKind
      status: string
    }

    if (r.status !== "queued") {
      res.writeHead(409)
      res.end(JSON.stringify({ error: "run not queued" }))
      return
    }

    const input: AgentRunInputPayload = { ...r.input_payload, agentKind: r.agent_kind }
    await processAgentRun(supabase, env, r.id, r.client_id, r.tax_return_id, input)

    res.writeHead(202, { "Content-Type": "application/json" })
    res.end(JSON.stringify({ accepted: true, runId }))
  })

  server.listen(env.HTTP_PORT)
  return server
}
