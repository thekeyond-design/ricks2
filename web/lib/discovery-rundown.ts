export const DISCOVERY_KEYS = [
  "new_employer",
  "side_income",
  "retirement",
  "marketplace",
  "family_change",
  "childcare",
  "home",
  "investments",
  "business",
  "charitable",
] as const

export type DiscoveryKey = (typeof DISCOVERY_KEYS)[number]

export const DISCOVERY_SITUATIONS: { key: DiscoveryKey; label: string }[] = [
  { key: "new_employer", label: "You worked for a new employer or in a new state" },
  { key: "side_income", label: "You had side income, gig work, or received a 1099" },
  { key: "retirement", label: "You took money from a 401(k), IRA, or pension" },
  { key: "marketplace", label: "You had Marketplace health insurance (Form 1095-A)" },
  { key: "family_change", label: "Your family situation changed — marriage, divorce, new dependent" },
  { key: "childcare", label: "You paid for childcare, college, or student loans" },
  { key: "home", label: "You bought, sold, or refinanced a home" },
  { key: "investments", label: "You bought or sold stocks, crypto, or investments" },
  { key: "business", label: "You started, bought, or closed a business or rental property" },
  { key: "charitable", label: "You made significant charitable gifts or had major medical expenses" },
]

export function isDiscoveryKey(k: string): k is DiscoveryKey {
  return (DISCOVERY_KEYS as readonly string[]).includes(k)
}

type RundownBlock = { heading: string; bullets: string[] }

const KEY_RUNDOWNS: Record<DiscoveryKey, RundownBlock> = {
  new_employer: {
    heading: "New employer or new state",
    bullets: [
      "All W-2s from every employer for the tax year.",
      "State withholding statements if you moved mid-year or worked in two states.",
      "Relocation expenses are limited for most individuals — bring dates and employer letters if applicable.",
    ],
  },
  side_income: {
    heading: "Side income, gig work, or 1099s",
    bullets: [
      "Every 1099-NEC / 1099-MISC and payer name and address.",
      "Mileage log or actual vehicle expenses if you claim car use for work.",
      "Home office details only if you qualify — square footage and exclusive-use notes.",
    ],
  },
  retirement: {
    heading: "401(k), IRA, or pension distributions",
    bullets: [
      "Form 1099-R for each distribution and rollover.",
      "Year-end statements showing basis if any after-tax contributions.",
      "If you did a rollover, dates and whether cash was sent to you vs trustee-to-trustee.",
    ],
  },
  marketplace: {
    heading: "Marketplace coverage (1095-A)",
    bullets: [
      "Form 1095-A for every month of Marketplace coverage.",
      "Premium tax credit reconciliation — we’ll match advance credits to actual coverage months.",
    ],
  },
  family_change: {
    heading: "Marriage, divorce, or dependents",
    bullets: [
      "Marriage / divorce date and spouse prior filing status if newly joint.",
      "Social Security cards or SSA letters for new dependents.",
      "Alimony: note whether your agreement is pre-2019 vs post-2019 rules.",
    ],
  },
  childcare: {
    heading: "Childcare, college, or student loans",
    bullets: [
      "Provider name, address, tax ID (EIN or SSN) and amounts paid for childcare credit.",
      "Form 1098-T for tuition and scholarship letters if applicable.",
      "Form 1098-E for student loan interest.",
    ],
  },
  home: {
    heading: "Home purchase, sale, or refinance",
    bullets: [
      "Closing statements (HUD-1 / Closing Disclosure) for buy/sell/refi.",
      "Property tax and mortgage interest (Forms 1098).",
      "If sold a primary home, cost basis records and any Form 1099-S.",
    ],
  },
  investments: {
    heading: "Stocks, crypto, or brokerage activity",
    bullets: [
      "Consolidated 1099-B / 1099-DIV from each broker; download full detail CSV if available.",
      "Crypto exchange year-end summaries and cost-basis notes.",
      "Wash sale and RSU vesting statements if you have equity comp.",
    ],
  },
  business: {
    heading: "Business or rental",
    bullets: [
      "Profit & loss (or QuickBooks export) and balance sheet if applicable.",
      "Asset purchases, loan statements, and mileage or actual auto records.",
      "Separate bank statements for each business entity.",
    ],
  },
  charitable: {
    heading: "Large gifts or major medical",
    bullets: [
      "Written acknowledgments for donations $250+ and appraisal for non-cash over $5,000.",
      "Medical insurance 1095-B/C and totals of unreimbursed expenses if itemizing.",
    ],
  },
}

export interface DiscoveryRundown {
  keys: DiscoveryKey[]
  blocks: RundownBlock[]
  /** Plain text for staff/agent handoff */
  staffSummary: string
  /** Short list of universal items */
  universal: string[]
}

export type ComplexityTier = "basic" | "standard" | "complex"

const HEAVY_KEYS: readonly DiscoveryKey[] = [
  "business",
  "investments",
  "marketplace",
  "side_income",
  "retirement",
]

/** Rough tier for quote UX — not a final fee quote. */
export function estimateComplexityTier(keys: DiscoveryKey[]): ComplexityTier {
  const n = keys.length
  const heavy = keys.filter((k) => HEAVY_KEYS.includes(k)).length
  if (n >= 7 || heavy >= 3) return "complex"
  if (n >= 4 || heavy >= 1) return "standard"
  return "basic"
}

export function complexityTierLabel(tier: ComplexityTier): string {
  if (tier === "basic") return "Basic"
  if (tier === "standard") return "Standard"
  return "Complex"
}

export function buildDiscoveryRundown(keys: string[]): DiscoveryRundown {
  const valid = keys.filter(isDiscoveryKey)
  const blocks = valid.map((k) => KEY_RUNDOWNS[k])

  const staffSummary =
    valid.length === 0
      ? "Client completed discovery with no situations selected."
      : `Discovery checklist (${valid.length} topics): ${valid
          .map((k) => KEY_RUNDOWNS[k].heading)
          .join("; ")}. Likely documents: ${blocks
          .flatMap((b) => b.bullets)
          .slice(0, 8)
          .join(" | ")}`

  const universal = [
    "Government-issued ID and Social Security numbers for everyone on the return.",
    "Prior-year federal and state returns if we have not prepared your file before.",
    "Use the secure portal for uploads — not email.",
  ]

  return { keys: valid, blocks, staffSummary, universal }
}
