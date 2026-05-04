import { createHash } from "node:crypto"

export interface RawRow {
  row_index: number
  raw: Record<string, string>
}

export interface ParsedImportBatch {
  rows: RawRow[]
  content_hash: string
  column_names: string[]
  row_count: number
}

/**
 * Parse a raw CSV string into structured rows.
 * Handles quoted fields, CRLF and LF line endings.
 * Does NOT require any external library — import rail must work offline.
 */
export function parseCsvText(csv: string): ParsedImportBatch {
  const normalized = csv.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim()
  const lines = splitCsvLines(normalized)

  if (lines.length === 0) {
    return { rows: [], content_hash: hash(csv), column_names: [], row_count: 0 }
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim())
  const rows: RawRow[] = []

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const values = parseCsvLine(line)
    const raw: Record<string, string> = {}
    for (let j = 0; j < headers.length; j++) {
      raw[headers[j]] = values[j]?.trim() ?? ""
    }
    rows.push({ row_index: i - 1, raw })
  }

  return {
    rows,
    content_hash: hash(csv),
    column_names: headers,
    row_count: rows.length,
  }
}

function splitCsvLines(text: string): string[] {
  // Split at newlines that are outside of quoted fields.
  const lines: string[] = []
  let current = ""
  let inQuote = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"') {
      if (inQuote && text[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuote = !inQuote
        current += ch
      }
    } else if (ch === "\n" && !inQuote) {
      lines.push(current)
      current = ""
    } else {
      current += ch
    }
  }
  if (current) lines.push(current)
  return lines
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = []
  let field = ""
  let inQuote = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') {
        field += '"'
        i++
      } else {
        inQuote = !inQuote
      }
    } else if (ch === "," && !inQuote) {
      fields.push(field)
      field = ""
    } else {
      field += ch
    }
  }
  fields.push(field)
  return fields
}

function hash(content: string): string {
  return createHash("sha256").update(content).digest("hex")
}
