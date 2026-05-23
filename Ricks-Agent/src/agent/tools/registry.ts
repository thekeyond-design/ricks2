/**
 * Central export for tool definitions used by the orchestrator.
 * Split into bookkeeping-specific and tax-specific registries.
 * Each tool has a kind tag so the orchestrator can load only the relevant set.
 */
export interface ToolDefinition {
  name: string
  description: string
  kind: "bookkeeping" | "tax" | "advisory" | "shared"
}

/** Shared tools available to both agents. */
export const sharedTools: ToolDefinition[] = [
  {
    name: "get_intake_snapshot",
    description: "Counts documents and reads linked tax return status for a client/run.",
    kind: "shared",
  },
  {
    name: "log_agent_event",
    description: "Appends an immutable audit event to the agent_audit_events table.",
    kind: "shared",
  },
]

/** Bookkeeping-only tools (bk_ prefix). */
export const bookkeepingTools: ToolDefinition[] = [
  {
    name: "bk_load_import_batch",
    description: "Loads normalized transactions from an import batch for classification.",
    kind: "bookkeeping",
  },
  {
    name: "bk_write_classification_results",
    description: "Persists classification results for a batch of normalized transactions.",
    kind: "bookkeeping",
  },
  {
    name: "bk_build_export",
    description: "Generates categorized ledger CSV and flagged-items review report as export artifacts.",
    kind: "bookkeeping",
  },
]

/** Tax-only tools (tax_ prefix). */
export const taxTools: ToolDefinition[] = [
  {
    name: "tax_list_organizer_answers",
    description: "Loads organizer answers for a client and tax year.",
    kind: "tax",
  },
  {
    name: "tax_list_documents",
    description: "Returns document index for a client (file name, type, scan status).",
    kind: "tax",
  },
  {
    name: "tax_load_import_batch",
    description: "Loads normalized transactions from an import batch for tax classification.",
    kind: "tax",
  },
  {
    name: "tax_build_export",
    description: "Generates Drake-ready prep packet, deduction matrix CSV, and audit binder index as export artifacts.",
    kind: "tax",
  },
]

/** Advisory-only tools (adv_ prefix). */
export const advisoryTools: ToolDefinition[] = [
  {
    name: "adv_read_bookkeeping_summary",
    description: "Reads latest bookkeeping run outputs for advisory context.",
    kind: "advisory",
  },
  {
    name: "adv_read_tax_prep_summary",
    description: "Reads latest tax run outputs for advisory context.",
    kind: "advisory",
  },
  {
    name: "adv_build_export",
    description: "Generates advisor report and client snapshot draft export artifacts.",
    kind: "advisory",
  },
]

export function getToolsForKind(kind: "bookkeeping" | "tax" | "advisory"): ToolDefinition[] {
  return [
    ...sharedTools,
    ...(kind === "bookkeeping" ? bookkeepingTools : kind === "advisory" ? advisoryTools : taxTools),
  ]
}
