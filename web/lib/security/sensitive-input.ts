const SSN_PATTERN = /\b\d{3}-?\d{2}-?\d{4}\b/

export function containsSensitiveIdPattern(value: string): boolean {
  const text = value.trim()
  if (!text) return false
  if (SSN_PATTERN.test(text)) return true
  const lower = text.toLowerCase()
  return lower.includes("social security") || lower.includes("ssn")
}
