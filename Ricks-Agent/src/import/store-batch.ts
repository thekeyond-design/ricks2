import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentKind } from "../types/agent-run.js"
import type { ParsedImportBatch } from "./parse-csv.js"
import { normalizeTransactions } from "./normalize-transactions.js"

/**
 * Persist an import batch and its normalized transactions to Supabase.
 * Returns the created batch ID.
 * No external API calls — works entirely from the provided parsed CSV.
 */
export async function storeImportBatch(
  supabase: SupabaseClient,
  opts: {
    clientId: string
    agentRunId: string | null
    agentKind: AgentKind
    taxReturnId: string | null
    label: string | null
    sourceFilename: string | null
    rawCsv: string
    createdBy: string | null
    batch: ParsedImportBatch
  }
): Promise<string> {
  const { data: batchRow, error: batchErr } = await supabase
    .from("import_batches")
    .insert({
      client_id: opts.clientId,
      agent_run_id: opts.agentRunId,
      agent_kind: opts.agentKind,
      tax_return_id: opts.taxReturnId,
      label: opts.label,
      source_filename: opts.sourceFilename,
      content_hash: opts.batch.content_hash,
      raw_csv: opts.rawCsv,
      metadata: { column_names: opts.batch.column_names, row_count: opts.batch.row_count },
      created_by: opts.createdBy,
    })
    .select("id")
    .single()

  if (batchErr || !batchRow) {
    throw new Error(`Failed to store import batch: ${batchErr?.message ?? "unknown"}`)
  }

  const batchId = (batchRow as { id: string }).id

  const normalized = normalizeTransactions(opts.batch.rows, opts.batch.column_names)

  if (normalized.length > 0) {
    const { error: txErr } = await supabase
      .from("normalized_transactions")
      .insert(
        normalized.map((tx) => ({
          import_batch_id: batchId,
          row_index: tx.row_index,
          posted_on: tx.posted_on,
          description: tx.description,
          amount: tx.amount,
          raw: tx.raw,
        }))
      )
    if (txErr) throw new Error(`Failed to store normalized transactions: ${txErr.message}`)
  }

  return batchId
}
