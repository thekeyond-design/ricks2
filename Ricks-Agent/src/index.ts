import { loadEnv } from "./config/env.js"
import { createServiceSupabase } from "./supabase/service-client.js"
import { runWorkerLoop } from "./worker/poll-queued-runs.js"
import { startHttpServer } from "./http/server.js"

async function main() {
  const env = loadEnv()
  const supabase = createServiceSupabase(env)

  if (env.AGENT_MODE === "http") {
    startHttpServer(env, supabase)
    console.log(`ricks-agent http listening on :${env.HTTP_PORT}`)
    return
  }

  const controller = new AbortController()
  process.on("SIGINT", () => controller.abort())
  process.on("SIGTERM", () => controller.abort())

  console.log(
    `ricks-agent worker polling every ${env.WORKER_POLL_INTERVAL_MS}ms (batch ${env.WORKER_BATCH_SIZE}) [provider: ${env.AI_PROVIDER}]`
  )
  await runWorkerLoop(supabase, env, env.WORKER_POLL_INTERVAL_MS, env.WORKER_BATCH_SIZE, controller.signal)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
