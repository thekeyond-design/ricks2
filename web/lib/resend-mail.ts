import { Resend } from "resend"

export function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim()
  if (!key) return null
  return new Resend(key)
}

export async function sendTransactionalEmail(input: {
  to: string
  subject: string
  html: string
  idempotencyKey: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const resend = getResend()
  if (!resend) return { ok: false, error: "RESEND_API_KEY is not set" }

  const from = process.env.RESEND_FROM_EMAIL?.trim()
  if (!from) return { ok: false, error: "RESEND_FROM_EMAIL is not set" }

  const { error } = await resend.emails.send(
    {
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
    },
    { idempotencyKey: input.idempotencyKey.slice(0, 256) }
  )

  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
