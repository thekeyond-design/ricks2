import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Verify HMAC-SHA256 webhook: signature = hex( HMAC-SHA256(secret, `${timestamp}.${rawBody}`) ).
 * Headers: x-agent-timestamp (unix ms), x-agent-signature: sha256=<hex> or raw hex.
 */
export function verifyAgentWebhookHmac(
  rawBody: string,
  timestampHeader: string,
  signatureHeader: string,
  secret: string,
  toleranceMs: number
): boolean {
  const ts = Number(timestampHeader)
  if (!Number.isFinite(ts) || ts < 0) return false
  if (Math.abs(Date.now() - ts) > toleranceMs) return false

  const payload = `${ts}.${rawBody}`
  const expectedHex = createHmac("sha256", secret).update(payload, "utf8").digest("hex")
  let provided = signatureHeader.trim()
  if (provided.toLowerCase().startsWith("sha256=")) {
    provided = provided.slice(7).trim()
  }
  if (provided.length !== expectedHex.length) return false
  try {
    return timingSafeEqual(Buffer.from(expectedHex, "hex"), Buffer.from(provided, "hex"))
  } catch {
    return false
  }
}
