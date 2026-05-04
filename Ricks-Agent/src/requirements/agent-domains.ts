/**
 * Authoritative split between the two production agents (per client plan).
 * Bookkeeping: ledger hygiene, categorization, close-ready exports — no final tax positions.
 * Tax: intake, classification, deduction matrix, Drake-ready packets, audit binder — human review before filing.
 */
export const AGENT_KINDS = ["tax", "bookkeeping"] as const
export type AgentKind = (typeof AGENT_KINDS)[number]

export function isAgentKind(v: unknown): v is AgentKind {
  return typeof v === "string" && (AGENT_KINDS as readonly string[]).includes(v)
}
