/** True when Resend can send (API key + verified from address). Safe to call on server only. */
export function isResendOutboundConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim())
}
