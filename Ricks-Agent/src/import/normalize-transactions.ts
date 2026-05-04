import type { RawRow } from "./parse-csv.js"

export interface NormalizedTransaction {
  row_index: number
  posted_on: string | null
  description: string | null
  amount: number | null
  raw: Record<string, string>
}

/**
 * Column name aliases for common export formats (QBO, bank CSV, etc.).
 * All matching is case-insensitive.
 */
const DATE_ALIASES = ["date", "posted date", "transaction date", "posted_date", "txn_date", "trans date"]
const DESC_ALIASES = ["description", "memo", "payee", "name", "merchant", "narrative", "details", "trans desc"]
const AMOUNT_ALIASES = ["amount", "debit", "credit", "transaction amount", "amt", "value", "sum"]

function findCol(headers: string[], aliases: string[]): string | null {
  const lower = headers.map((h) => h.toLowerCase().trim())
  for (const alias of aliases) {
    const idx = lower.indexOf(alias.toLowerCase())
    if (idx !== -1) return headers[idx]
  }
  return null
}

function parseAmount(raw: string | undefined): number | null {
  if (!raw) return null
  const cleaned = raw.replace(/[$,\s]/g, "").replace(/\(([^)]+)\)/, "-$1")
  const n = parseFloat(cleaned)
  return isNaN(n) ? null : n
}

function parseDate(raw: string | undefined): string | null {
  if (!raw?.trim()) return null
  // Accept MM/DD/YYYY, YYYY-MM-DD, M/D/YY, etc.
  const cleaned = raw.trim()
  const d = new Date(cleaned)
  if (!isNaN(d.getTime())) {
    return d.toISOString().split("T")[0]
  }
  return cleaned
}

export function normalizeTransactions(
  rows: RawRow[],
  columnNames: string[]
): NormalizedTransaction[] {
  const dateCol = findCol(columnNames, DATE_ALIASES)
  const descCol = findCol(columnNames, DESC_ALIASES)
  const amtCol = findCol(columnNames, AMOUNT_ALIASES)

  return rows.map((row) => ({
    row_index: row.row_index,
    posted_on: dateCol ? parseDate(row.raw[dateCol]) : null,
    description: descCol ? (row.raw[descCol]?.trim() || null) : null,
    amount: amtCol ? parseAmount(row.raw[amtCol]) : null,
    raw: row.raw,
  }))
}
