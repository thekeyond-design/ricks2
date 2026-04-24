import { z } from "zod"

const envSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  N8N_API_URL: z.string().url().optional(),
  N8N_API_KEY: z.string().optional(),
  WORKER_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(5000),
  WORKER_BATCH_SIZE: z.coerce.number().int().positive().max(50).default(3),
  HTTP_PORT: z.coerce.number().int().positive().default(8787),
  AGENT_WEBHOOK_SECRET: z.string().optional(),
  AGENT_MODE: z.enum(["worker", "http"]).default("worker"),
})

export type Env = z.infer<typeof envSchema>

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const msg = parsed.error.flatten().fieldErrors
    throw new Error(`Invalid environment: ${JSON.stringify(msg)}`)
  }
  return parsed.data
}
