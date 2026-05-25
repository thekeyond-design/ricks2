import { createHash } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { TaxAdvisoryOutput } from "../schemas/tax-advisory-output.js"

/**
 * Builds advisory handoff artifacts for human review and client-safe delivery.
 * No external API calls — pure text generation from AI-structured output.
 */
export async function buildTaxAdvisoryExport(
  supabase: SupabaseClient,
  opts: {
    clientId: string
    agentRunId: string
    taxYear: number | null
    entityType: string | null
    agentOutput: TaxAdvisoryOutput
  }
): Promise<string[]> {
  const { clientId, agentRunId, taxYear, entityType, agentOutput } = opts
  const artifactIds: string[] = []

  const advisorLines: string[] = [
    "# Advisor Diagnostic Report",
    `**Client Run:** ${agentRunId}`,
    `**Tax Year:** ${taxYear ?? "Unknown"}`,
    `**Entity / Service Type:** ${entityType ?? "Unknown"}`,
    `**Category:** ${agentOutput.advisory_category}`,
    `**Confidence Score:** ${agentOutput.confidence_score}`,
    `**Generated:** ${new Date().toISOString()}`,
    "",
    "> Co-pilot output only. Human advisor review is required before recommendations are delivered.",
    "",
    "## Summary",
    agentOutput.summary,
    "",
    "## Potential Savings Areas",
    ...agentOutput.potential_savings_areas.map((s) => `- ${s}`),
    "",
    "## Risk Flags",
    ...(agentOutput.risk_flags.length ? agentOutput.risk_flags.map((r) => `- ${r}`) : ["- None noted"]),
    "",
    "## Missing Documents / Facts",
    ...(agentOutput.missing_items.length ? agentOutput.missing_items.map((m) => `- [ ] ${m}`) : ["- None listed"]),
    "",
    "## Recommended Actions",
  ]

  for (const action of agentOutput.recommended_actions) {
    advisorLines.push(
      `### ${action.recommendation}`,
      `- Why it matters: ${action.why_it_matters}`,
      `- Potential tax impact: ${action.potential_tax_impact}`,
      `- Risk level: ${action.risk_level}`,
      `- Confidence: ${action.confidence_score}`,
      `- Human review required: ${action.human_review_required ? "yes" : "no"}`,
      "- Required documents:",
      ...(action.required_documents.length ? action.required_documents.map((d) => `  - ${d}`) : ["  - none specified"]),
      "- Implementation steps:",
      ...(action.implementation_steps.length ? action.implementation_steps.map((s) => `  - ${s}`) : ["  - pending advisor determination"]),
      ""
    )
  }

  advisorLines.push(
    "## Routing Flags",
    `- Insurance review needed: ${agentOutput.insurance_review_needed ? "yes" : "no"}`,
    `- Estate planning review needed: ${agentOutput.estate_planning_review_needed ? "yes" : "no"}`,
    `- Retirement strategy needed: ${agentOutput.retirement_strategy_needed ? "yes" : "no"}`,
    `- Entity review needed: ${agentOutput.entity_review_needed ? "yes" : "no"}`,
    "",
    "## Assumptions",
    ...(agentOutput.assumptions.length ? agentOutput.assumptions.map((a) => `- ${a}`) : ["- None listed"]),
    "",
    "## Advisor Notes",
    agentOutput.advisor_notes || "_No notes._"
  )

  if (agentOutput.budget_recommendations.length > 0) {
    advisorLines.push("", "## Budget Recommendations", ...agentOutput.budget_recommendations.map((r) => `- ${r}`))
  }

  const advisorId = await persistArtifact(supabase, {
    clientId,
    agentRunId,
    agentKind: "advisory",
    format: "markdown",
    fileName: `advisory_diagnostic_report_${taxYear ?? "unknown"}_${datestamp()}.md`,
    content: advisorLines.join("\n"),
    metadata: {
      tax_year: taxYear,
      entity_type: entityType,
      target_system: "advisor_review_dashboard",
      integration_mode: "manual_handoff",
    },
  })
  artifactIds.push(advisorId)

  const clientLines: string[] = [
    "# Your Tax Advisory Snapshot (Draft)",
    "",
    "This draft is generated from the information currently on file and requires advisor review before implementation.",
    "",
    "## What We Identified",
    ...(agentOutput.potential_savings_areas.length
      ? agentOutput.potential_savings_areas.map((s) => `- ${s}`)
      : ["- We are still gathering enough information to identify clear opportunities."]),
    "",
    "## Missing Items",
    ...(agentOutput.missing_items.length ? agentOutput.missing_items.map((m) => `- ${m}`) : ["- None right now."]),
    "",
    "## Next Steps",
    ...(agentOutput.recommended_next_steps.length
      ? agentOutput.recommended_next_steps.map((s) => `- ${s}`)
      : ["- Advisor review in progress."]),
    ...(agentOutput.budget_recommendations.length
      ? ["", "## Budget Planning Suggestions", ...agentOutput.budget_recommendations.map((r) => `- ${r}`)]
      : []),
    "",
    agentOutput.draft_client_message || "",
  ].filter(Boolean)

  const clientIdArtifact = await persistArtifact(supabase, {
    clientId,
    agentRunId,
    agentKind: "advisory",
    format: "markdown",
    fileName: `client_tax_advisory_snapshot_${taxYear ?? "unknown"}_${datestamp()}.md`,
    content: clientLines.join("\n"),
    metadata: {
      tax_year: taxYear,
      audience: "client_draft",
      integration_mode: "human_approval_required",
    },
  })
  artifactIds.push(clientIdArtifact)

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

function datestamp(): string {
  return new Date().toISOString().split("T")[0]
}
