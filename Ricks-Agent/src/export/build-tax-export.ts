import { createHash } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { TaxAgentOutput } from "../schemas/tax-output.js"

/**
 * Builds a Drake handoff prep packet and audit binder index, persists as export_artifacts.
 * No external API calls — pure Markdown/CSV generation from AI-structured output.
 */
export async function buildTaxExport(
  supabase: SupabaseClient,
  opts: {
    clientId: string
    agentRunId: string
    taxYear: number | null
    entityType: string | null
    agentOutput: TaxAgentOutput
  }
): Promise<string[]> {
  const { clientId, agentRunId, taxYear, entityType, agentOutput } = opts
  const artifactIds: string[] = []

  // Drake Handoff Prep Packet (Markdown)
  const drakeLines: string[] = [
    `# Drake Handoff Preparation Packet`,
    `**Client Run:** ${agentRunId}`,
    `**Tax Year:** ${taxYear ?? "Unknown"}`,
    `**Entity Type:** ${entityType ?? "Unknown"}`,
    `**Generated:** ${new Date().toISOString()}`,
    "",
    "> Co-pilot output only. All items must be reviewed and approved by a licensed CPA/EA before entry into Drake.",
    "",
    "## Summary",
    agentOutput.summary,
    "",
    "## Screen-by-Screen Checklist",
  ]
  for (const screen of agentOutput.drake_prep_packet.screen_checklist) {
    drakeLines.push(`\n### ${screen.screen} [${screen.status.toUpperCase()}]`)
    for (const item of screen.items) {
      drakeLines.push(`- ${item}`)
    }
  }

  drakeLines.push("", "## Open Items")
  for (const item of agentOutput.drake_prep_packet.open_items) {
    drakeLines.push(`- [ ] ${item}`)
  }

  drakeLines.push("", "## Reviewer Flags")
  for (const flag of agentOutput.drake_prep_packet.reviewer_flags) {
    drakeLines.push(`- **FLAG:** ${flag}`)
  }

  drakeLines.push("", "## Preparer Notes")
  drakeLines.push(agentOutput.drake_prep_packet.preparer_notes || "_No notes._")

  drakeLines.push("", "## Source Document Index")
  for (const doc of agentOutput.drake_prep_packet.source_document_index) {
    drakeLines.push(`- ${doc}`)
  }

  const drakeContent = drakeLines.join("\n")
  const drakeId = await persistArtifact(supabase, {
    clientId, agentRunId, agentKind: "tax",
    format: "markdown",
    fileName: `drake_prep_packet_${taxYear ?? "unknown"}_${datestamp()}.md`,
    content: drakeContent,
    metadata: {
      tax_year: taxYear,
      entity_type: entityType,
      target_system: "drake",
      integration_mode: "manual_handoff",
    },
  })
  artifactIds.push(drakeId)

  // Deduction Matrix CSV
  const deductionLines: string[] = [
    "Deduction,TaxCategory,Amount,EvidenceStatus,RiskLevel,BusinessPurpose,RecommendedAction,ReviewerNote,ClientQuestion,DrakeMappingNote,EvidenceScore,BusinessPurposeScore,CategoryFitScore,SubstantiationScore,RoutineRiskScore,DefenseTotal,RequiresSeniorReview",
  ]
  for (const d of agentOutput.deduction_matrix) {
    deductionLines.push([
      csvEscape(d.name),
      csvEscape(d.tax_category),
      d.amount ?? "",
      d.evidence_status,
      d.risk_level,
      csvEscape(d.business_purpose ?? ""),
      d.recommended_action,
      csvEscape(d.reviewer_note ?? ""),
      csvEscape(d.client_question ?? ""),
      csvEscape(d.drake_mapping_note ?? ""),
      d.evidence_score ?? "",
      d.business_purpose_score ?? "",
      d.tax_category_fit_score ?? "",
      d.substantiation_score ?? "",
      d.routine_risk_score ?? "",
      d.defense_total ?? "",
      d.requires_senior_review === true ? "yes" : d.requires_senior_review === false ? "no" : "",
    ].join(","))
  }
  const deductionCsv = deductionLines.join("\n")
  const deductionId = await persistArtifact(supabase, {
    clientId, agentRunId, agentKind: "tax",
    format: "csv",
    fileName: `deduction_matrix_${taxYear ?? "unknown"}_${datestamp()}.csv`,
    content: deductionCsv,
    metadata: {
      tax_year: taxYear,
      target_system: "drake",
      integration_mode: "manual_handoff",
    },
  })
  artifactIds.push(deductionId)

  // Missing Items / Audit Binder Index (Markdown)
  const binderLines: string[] = [
    `# Audit Binder Index`,
    `**Tax Year:** ${taxYear ?? "Unknown"}`,
    `**Generated:** ${new Date().toISOString()}`,
    "",
    "## Binder Tabs",
  ]
  for (const tab of agentOutput.audit_binder_index.tabs) {
    binderLines.push(`- **${tab.tab}** [${tab.status.toUpperCase()}]${tab.notes ? `: ${tab.notes}` : ""}`)
  }

  binderLines.push("", "## Missing Items Checklist")
  for (const item of agentOutput.missing_items) {
    binderLines.push(`- [ ] ${item}`)
  }

  binderLines.push("", "## Recommended Next Steps")
  for (const step of agentOutput.recommended_next_steps) {
    binderLines.push(`- ${step}`)
  }

  const binderContent = binderLines.join("\n")
  const binderId = await persistArtifact(supabase, {
    clientId, agentRunId, agentKind: "tax",
    format: "markdown",
    fileName: `audit_binder_index_${taxYear ?? "unknown"}_${datestamp()}.md`,
    content: binderContent,
    metadata: {
      tax_year: taxYear,
      target_system: "drake",
      integration_mode: "manual_handoff",
    },
  })
  artifactIds.push(binderId)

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
