"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { createHash } from "node:crypto"
import { staffAdminPage } from "@/lib/staff-console-path"
import type { AgentKind } from "@/types/database"

/**
 * Accept a raw CSV paste or file text upload, store as import_batch,
 * and normalize into normalized_transactions.
 * No external API calls — file-only import rail.
 */
export async function createImportBatch(formData: FormData) {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const agentKind = ((formData.get("agentKind") as string | null)?.trim() ?? "bookkeeping") as AgentKind
  const taxReturnId = (formData.get("taxReturnId") as string | null)?.trim() || null
  const label = (formData.get("label") as string | null)?.trim() || null
  const sourceFilename = (formData.get("sourceFilename") as string | null)?.trim() || null
  const rawCsv = (formData.get("rawCsv") as string | null) ?? ""

  if (!clientId || !rawCsv.trim()) return { error: "clientId and rawCsv are required" }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Unauthorized" }

  const contentHash = createHash("sha256").update(rawCsv).digest("hex")

  // Parse column headers from first line
  const firstLine = rawCsv.split("\n")[0] ?? ""
  const columnNames = firstLine.split(",").map((c) => c.replace(/"/g, "").trim())

  const { data: batch, error: batchErr } = await supabase
    .from("import_batches" as never)
    .insert({
      client_id: clientId,
      agent_run_id: null,
      agent_kind: agentKind,
      tax_return_id: taxReturnId,
      label,
      source_filename: sourceFilename,
      content_hash: contentHash,
      raw_csv: rawCsv,
      metadata: { column_names: columnNames },
      created_by: user.id,
    } as never)
    .select("id")
    .single()

  if (batchErr || !batch) return { error: batchErr?.message ?? "Failed to create batch" }

  const batchId = (batch as { id: string }).id

  // Normalize rows
  const lines = rawCsv.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim().split("\n")
  const headers = columnNames

  const DATE_ALIASES = ["date", "posted date", "transaction date", "posted_date", "txn_date"]
  const DESC_ALIASES = ["description", "memo", "payee", "name", "merchant", "narrative"]
  const AMOUNT_ALIASES = ["amount", "debit", "credit", "transaction amount", "amt"]

  const lowerH = headers.map((h) => h.toLowerCase())
  const dateCol = headers[lowerH.findIndex((h) => DATE_ALIASES.includes(h))] ?? null
  const descCol = headers[lowerH.findIndex((h) => DESC_ALIASES.includes(h))] ?? null
  const amtCol = headers[lowerH.findIndex((h) => AMOUNT_ALIASES.includes(h))] ?? null

  const txRows: {
    import_batch_id: string
    row_index: number
    posted_on: string | null
    description: string | null
    amount: number | null
    raw: Record<string, string>
  }[] = []

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const values = line.split(",").map((v) => v.replace(/^"|"$/g, "").trim())
    const raw: Record<string, string> = {}
    for (let j = 0; j < headers.length; j++) raw[headers[j]] = values[j] ?? ""

    const amtRaw = amtCol ? raw[amtCol] : null
    const amount = amtRaw ? parseFloat(amtRaw.replace(/[$,\s]/g, "")) : null

    txRows.push({
      import_batch_id: batchId,
      row_index: i - 1,
      posted_on: dateCol ? (raw[dateCol] || null) : null,
      description: descCol ? (raw[descCol] || null) : null,
      amount: isNaN(amount as number) ? null : amount,
      raw,
    })
  }

  if (txRows.length > 0) {
    await supabase.from("normalized_transactions" as never).insert(txRows as never)
  }

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  return { batchId, rowCount: txRows.length }
}

/**
 * Fetch export artifacts for a client (for download links in the admin UI).
 */
export async function getExportArtifacts(clientId: string, agentRunId?: string): Promise<Record<string, unknown>[]> {
  // Staff-only helper (called from admin client folder). Service role avoids empty reads when
  // the browser session / JWT is out of sync with profiles.role.
  const supabase = createAdminClient()

  // Cast through unknown to bypass generated types until migration is applied
  const sb = supabase as unknown as {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (col: string, val: string) => {
          eq: (col: string, val: string) => { order: (col: string, opts: object) => Promise<{ data: Record<string, unknown>[] | null }> }
          order: (col: string, opts: object) => Promise<{ data: Record<string, unknown>[] | null }>
        }
        order: (col: string, opts: object) => Promise<{ data: Record<string, unknown>[] | null }>
      }
    }
  }

  let chain = sb.from("export_artifacts").select("id, agent_kind, format, file_name, content_hash, metadata, created_at").eq("client_id", clientId)
  if (agentRunId) chain = chain.eq("agent_run_id", agentRunId) as typeof chain

  const { data } = await (chain as unknown as { order: (col: string, opts: object) => Promise<{ data: Record<string, unknown>[] | null }> })
    .order("created_at", { ascending: false })

  return data ?? []
}
