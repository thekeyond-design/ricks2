import type { Env } from "../config/env.js"

/** Call n8n workflows or public API when orchestration lives outside this worker. */
export async function triggerN8nWebhook(_env: Env, _path: string, _payload: unknown): Promise<void> {
  // Implement with N8N_API_URL / N8N_API_KEY or signed webhook URLs.
}
