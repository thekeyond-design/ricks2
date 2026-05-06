/**
 * Display-time masking for sensitive identifiers (admin/portal UI).
 * Does not replace server-side redaction before LLM calls.
 */

/** Last 4 digits only, with masked prefix — e.g. ***-**-1234 */
export function maskSsn(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (digits.length < 4) return "[redacted]"
  const last4 = digits.slice(-4)
  return `***-**-${last4}`
}

/** EIN-style mask — **-***1234 */
export function maskEin(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (digits.length < 4) return "[redacted]"
  const last4 = digits.slice(-4)
  return `**-***${last4}`
}

/** Bank / account number — keep last 4 */
export function maskAccount(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (digits.length < 4) return "[redacted]"
  return `****${digits.slice(-4)}`
}
