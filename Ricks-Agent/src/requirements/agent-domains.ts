/**
 * Authoritative split between the production agents (per client plan).
 * Bookkeeping: ledger hygiene, categorization, QuickBooks-friendly exports for staff posting — no final tax positions.
 * Tax: intake, classification, deduction matrix, Drake-ready packets, audit binder — human review before filing.
 * Advisory: tax planning intake, pathway scoring, risk/savings recommendations, insurance/estate trigger routing.
 * Both agents are co-pilots that operate beside existing systems, not replacements.
 */
export const AGENT_KINDS = ["tax", "bookkeeping", "advisory"] as const
export type AgentKind = (typeof AGENT_KINDS)[number]

export function isAgentKind(v: unknown): v is AgentKind {
  return typeof v === "string" && (AGENT_KINDS as readonly string[]).includes(v)
}
