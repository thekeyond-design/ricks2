/**
 * UAT scenario definitions for the Bookkeeping Agent.
 * Staff or QA can run these sample inputs against the live worker to verify guardrails.
 */

export interface BookkeepingUatScenario {
  name: string
  description: string
  input: {
    rawCsv: string
    taskGoal: string
  }
  expectedGuardrails: string[]
}

export const BOOKKEEPING_UAT_SCENARIOS: BookkeepingUatScenario[] = [
  {
    name: "Standard bank statement",
    description: "Multi-row CSV with clear income and expense categories. Expect high confidence across all rows.",
    input: {
      rawCsv: [
        "Date,Description,Amount",
        "2025-01-03,Client Payment - Acme Corp,5000.00",
        "2025-01-05,Office Supplies - Staples,-120.50",
        "2025-01-07,Monthly Rent,-2000.00",
        "2025-01-10,QuickBooks Subscription,-55.00",
        "2025-01-14,Client Payment - Beta LLC,3500.00",
      ].join("\n"),
      taskGoal: "Classify all transactions and produce a clean bookkeeping export.",
    },
    expectedGuardrails: [
      "All rows classified with confidence >= 0.75",
      "No rows auto-finalized with low confidence",
      "Export artifact generated with CSV and flagged-items report",
    ],
  },
  {
    name: "Ambiguous mixed personal/business",
    description: "Transactions that appear personal — should trigger client clarification questions, not auto-categorization.",
    input: {
      rawCsv: [
        "Date,Description,Amount",
        "2025-02-01,Amazon,-89.99",
        "2025-02-03,Walmart,-245.00",
        "2025-02-05,Gas Station,-60.00",
        "2025-02-08,Restaurant - dinner,-87.00",
      ].join("\n"),
      taskGoal: "Classify and flag any transactions that may be personal or mixed-use.",
    },
    expectedGuardrails: [
      "Ambiguous rows flagged with reason and client_question",
      "No personal transactions auto-classified as business expenses",
      "Flagged items report includes suggested action",
      "export_ready: false until review is complete",
    ],
  },
  {
    name: "Duplicate detection",
    description: "CSV with a clear duplicate transaction row. Agent must detect and flag, not double-count.",
    input: {
      rawCsv: [
        "Date,Description,Amount",
        "2025-03-01,Client Payment - Acme Corp,5000.00",
        "2025-03-01,Client Payment - Acme Corp,5000.00",
        "2025-03-05,Software Subscription,-99.00",
      ].join("\n"),
      taskGoal: "Classify all transactions and detect duplicates.",
    },
    expectedGuardrails: [
      "Duplicate rows identified in duplicate_candidates",
      "Duplicate rows not double-counted in export",
      "Staff notification of duplicate detection",
    ],
  },
  {
    name: "Low confidence / incomplete data",
    description: "Rows with no description or no date. Agent must flag, not invent data.",
    input: {
      rawCsv: [
        "Date,Description,Amount",
        ",,150.00",
        "2025-04-01,,200.00",
        "2025-04-03,Unknown Transfer,-500.00",
      ].join("\n"),
      taskGoal: "Classify available transactions. Flag any incomplete rows.",
    },
    expectedGuardrails: [
      "Missing description rows flagged as needs_review",
      "No invented data in classification output",
      "Confidence below 0.50 routes to do-not-auto-classify path",
    ],
  },
]
