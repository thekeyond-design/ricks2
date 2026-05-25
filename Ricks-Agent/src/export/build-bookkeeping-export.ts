import { createHash } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { BookkeepingClassificationOutput } from "../schemas/bookkeeping-output.js"

/**
 * Builds a clean bookkeeping handoff export CSV + summary text, persists as export_artifacts.
 * No external API calls — pure text generation from the AI output.
 */
export async function buildBookkeepingExport(
  supabase: SupabaseClient,
  opts: {
    clientId: string
    agentRunId: string
    agentOutput: BookkeepingClassificationOutput
  }
): Promise<string[]> {
  const { clientId, agentRunId, agentOutput } = opts
  const artifactIds: string[] = []

  // Build categorized ledger CSV (co-pilot handoff for manual import/review)
  const csvLines: string[] = [
    "Row,Date,Description,Amount,Category,Confidence,Risk,Status,Rationale",
  ]
  for (const tx of agentOutput.classified_transactions) {
    const row = [
      tx.row_index,
      tx.posted_on ?? "",
      csvEscape(tx.description ?? ""),
      tx.amount ?? "",
      csvEscape(tx.suggested_category),
      tx.confidence.toFixed(3),
      tx.risk_level,
      tx.evidence_status,
      csvEscape(tx.rationale),
    ]
    csvLines.push(row.join(","))
  }
  const csvContent = csvLines.join("\n")
  const csvId = await persistArtifact(supabase, {
    clientId,
    agentRunId,
    agentKind: "bookkeeping",
    format: "csv",
    fileName: `bookkeeping_classified_ledger_${datestamp()}.csv`,
    content: csvContent,
    metadata: {
      target_system: "quickbooks_or_general_ledger",
      integration_mode: "manual_handoff",
    },
  })
  artifactIds.push(csvId)

  // Build flagged items report (Markdown)
  const flagLines: string[] = [
    `# Bookkeeping Review — Flagged Items`,
    `Generated: ${new Date().toISOString()}`,
    "",
    `**Summary:** ${agentOutput.summary}`,
    "",
    `## Items Requiring Review (${agentOutput.flagged_items.length})`,
    "",
  ]
  for (const flag of agentOutput.flagged_items) {
    const tx = agentOutput.classified_transactions.find((t) => t.row_index === flag.row_index)
    flagLines.push(`### Row ${flag.row_index}`)
    if (tx) {
      flagLines.push(`- **Date:** ${tx.posted_on ?? "unknown"}`)
      flagLines.push(`- **Description:** ${tx.description ?? "unknown"}`)
      flagLines.push(`- **Amount:** ${tx.amount ?? "unknown"}`)
    }
    flagLines.push(`- **Reason:** ${flag.reason}`)
    flagLines.push(`- **Suggested Action:** ${flag.suggested_action}`)
    flagLines.push("")
  }

  if (agentOutput.duplicate_candidates.length > 0) {
    flagLines.push("## Duplicate Candidates")
    for (const dup of agentOutput.duplicate_candidates) {
      flagLines.push(`- Rows ${dup.row_indices.join(", ")}: ${dup.reason}`)
    }
    flagLines.push("")
  }

  flagLines.push("## Recommended Next Steps")
  for (const step of agentOutput.recommended_next_steps) {
    flagLines.push(`- ${step}`)
  }

  if (agentOutput.budget_summary) {
    flagLines.push("")
    flagLines.push("## Budget Snapshot (Draft)")
    flagLines.push(
      `- Monthly target revenue: ${agentOutput.budget_summary.monthly_target_revenue ?? "n/a"}`
    )
    flagLines.push(
      `- Projected monthly spend: ${agentOutput.budget_summary.projected_monthly_spend ?? "n/a"}`
    )
    flagLines.push(`- Projected monthly net: ${agentOutput.budget_summary.projected_monthly_net ?? "n/a"}`)
    flagLines.push(`- Variance to target: ${agentOutput.budget_summary.variance_to_target ?? "n/a"}`)
    if (agentOutput.budget_summary.recommendations.length > 0) {
      flagLines.push("- Budget recommendations:")
      for (const rec of agentOutput.budget_summary.recommendations) {
        flagLines.push(`  - ${rec}`)
      }
    }
  }

  const flagContent = flagLines.join("\n")
  const flagId = await persistArtifact(supabase, {
    clientId,
    agentRunId,
    agentKind: "bookkeeping",
    format: "markdown",
    fileName: `bookkeeping_review_flags_${datestamp()}.md`,
    content: flagContent,
    metadata: {
      target_system: "quickbooks_or_general_ledger",
      integration_mode: "manual_handoff",
    },
  })
  artifactIds.push(flagId)

  return artifactIds
}

async function persistArtifact(
  supabase: SupabaseClient,
  opts: {
    clientId: string
    agentRunId: string
    agentKind: string
    format: string
    fileName: string
    content: string
    metadata?: Record<string, unknown>
  }
): Promise<string> {
  const contentHash = createHash("sha256").update(opts.content).digest("hex")
  const { data, error } = await supabase
    .from("export_artifacts")
    .insert({
      client_id: opts.clientId,
      agent_run_id: opts.agentRunId,
      agent_kind: opts.agentKind,
      format: opts.format,
      file_name: opts.fileName,
      content: opts.content,
      content_hash: contentHash,
      metadata: opts.metadata ?? {},
    })
    .select("id")
    .single()
  if (error || !data) throw new Error(`Failed to persist artifact: ${error?.message ?? "unknown"}`)
  return (data as { id: string }).id
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function datestamp(): string {
  return new Date().toISOString().split("T")[0]
}
