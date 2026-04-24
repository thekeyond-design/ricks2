/** Eastern Time — office is NC; individual filing deadlines follow US calendar in this zone. */
export const TAX_FILING_TIME_ZONE = "America/New_York" as const

export type EasternDateParts = {
  year: number
  month: number
  day: number
}

/**
 * Wall-calendar date in `America/New_York` for an instant (typically `new Date()`).
 * Uses `Intl` (no extra deps). Safe for server components and API routes.
 */
export function getEasternDateParts(instant: Date = new Date(), timeZone: string = TAX_FILING_TIME_ZONE): EasternDateParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  const parts = formatter.formatToParts(instant)
  const map: Record<string, string> = {}
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value
  }
  const year = Number.parseInt(map.year ?? "", 10)
  const month = Number.parseInt(map.month ?? "", 10)
  const day = Number.parseInt(map.day ?? "", 10)
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    const fallback = new Date(instant)
    return { year: fallback.getFullYear(), month: fallback.getMonth() + 1, day: fallback.getDate() }
  }
  return { year, month, day }
}

/** Compare (month, day) tuples on the same civil year `year` (Eastern). Returns -1 if a < b, 0 equal, 1 if a > b. */
export function compareMonthDay(
  a: { month: number; day: number },
  b: { month: number; day: number }
): number {
  if (a.month !== b.month) return a.month < b.month ? -1 : 1
  if (a.day !== b.day) return a.day < b.day ? -1 : a.day > b.day ? 1 : 0
  return 0
}
