import type { Env } from "../config/env.js"

interface LlmCallOptions {
  systemPrompt: string
  userMessage: string
  expectJson?: boolean
}

/**
 * Unified LLM caller supporting OpenAI and Anthropic.
 * Provider is selected via env.AI_PROVIDER.
 * Returns the raw text content of the first response message.
 */
export async function callLlm(env: Env, opts: LlmCallOptions): Promise<string> {
  if (env.AI_PROVIDER === "anthropic") {
    return callAnthropic(env, opts)
  }
  return callOpenAI(env, opts)
}

async function callOpenAI(env: Env, opts: LlmCallOptions): Promise<string> {
  if (!env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is required for AI_PROVIDER=openai")

  const body = {
    model: env.OPENAI_MODEL,
    max_tokens: env.AI_MAX_TOKENS,
    messages: [
      { role: "system", content: opts.systemPrompt },
      { role: "user", content: opts.userMessage },
    ],
    ...(opts.expectJson ? { response_format: { type: "json_object" } } : {}),
  }

  const resp = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify(body),
  })

  if (!resp.ok) {
    const text = await resp.text()
    throw new Error(`OpenAI API error ${resp.status}: ${text}`)
  }

  const data = await resp.json() as { choices: Array<{ message: { content: string } }> }
  const content = data.choices[0]?.message?.content
  if (!content) throw new Error("OpenAI returned empty content")
  return content
}

async function callAnthropic(env: Env, opts: LlmCallOptions): Promise<string> {
  if (!env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is required for AI_PROVIDER=anthropic")

  const body = {
    model: env.ANTHROPIC_MODEL,
    max_tokens: env.AI_MAX_TOKENS,
    system: opts.systemPrompt,
    messages: [{ role: "user", content: opts.userMessage }],
  }

  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  })

  if (!resp.ok) {
    const text = await resp.text()
    throw new Error(`Anthropic API error ${resp.status}: ${text}`)
  }

  const data = await resp.json() as { content: Array<{ type: string; text: string }> }
  const block = data.content.find((b) => b.type === "text")
  if (!block?.text) throw new Error("Anthropic returned empty content")
  return block.text
}
