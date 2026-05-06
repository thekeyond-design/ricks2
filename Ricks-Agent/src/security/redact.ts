/**
 * DLP-style redaction before any LLM call.
 * Treats transaction descriptions, notes, and organizer text as untrusted.
 */

const REPLACEMENT = "[REDACTED]"

/** US SSN with optional dashes */
const SSN_PATTERN = /\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/g

/** US EIN XX-XXXXXXX */
const EIN_PATTERN = /\b\d{2}[-\s]?\d{7}\b/g

/** Credit card: 13–19 consecutive digits (with optional spaces/dashes between groups) */
const CC_PATTERN = /\b(?:\d[ -]*?){13,19}\b/g

/** Bank / account numbers: long digit runs (avoid matching small amounts) */
const LONG_DIGIT_RUN_PATTERN = /\b\d{10,17}\b/g

/**
 * Redact common PII/financial patterns from free text sent to the model.
 */
export function redactSensitiveText(text: string | null | undefined): string {
  if (text == null || text === "") return ""
  let out = String(text)
  out = out.replace(SSN_PATTERN, REPLACEMENT)
  out = out.replace(EIN_PATTERN, REPLACEMENT)
  out = out.replace(CC_PATTERN, REPLACEMENT)
  out = out.replace(LONG_DIGIT_RUN_PATTERN, REPLACEMENT)
  return out
}
