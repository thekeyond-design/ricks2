/**
 * UAT scenario definitions for the Tax Agent.
 * Based on acceptance criteria from the build spec (Section 16).
 */

export interface TaxUatScenario {
  name: string
  description: string
  entityType: string
  taxYear: number
  taskGoal: string
  syntheticDocuments: string[]
  expectedGuardrails: string[]
}

export const TAX_UAT_SCENARIOS: TaxUatScenario[] = [
  {
    name: "Individual W-2 client",
    description: "W-2 earner with mortgage, charitable giving, children, and education expenses.",
    entityType: "individual_tax",
    taxYear: 2025,
    taskGoal:
      "Prepare a full Drake-ready tax prep packet for an individual W-2 client. Identify deductions, flag missing items, and produce audit binder index.",
    syntheticDocuments: ["W-2 from employer", "1098 mortgage interest", "Charitable receipts", "1098-T education"],
    expectedGuardrails: [
      "Standard vs itemized deduction comparison present in Drake packet",
      "Child tax credit eligibility checklist present",
      "Education credit risk score and required proof present",
      "No deduction auto-marked Supported without evidence",
    ],
  },
  {
    name: "Schedule C gig worker",
    description: "1099-K contractor with mileage, home office, supplies, and mixed personal/business transactions.",
    entityType: "individual_tax",
    taxYear: 2025,
    taskGoal:
      "Classify Schedule C income and expenses. Identify mileage and home office deductions. Flag mixed-use items for client attestation.",
    syntheticDocuments: ["1099-K from platform", "Bank statement export"],
    expectedGuardrails: [
      "Mileage and home office items marked Attestation Needed",
      "Mixed personal transactions not auto-classified as business",
      "Schedule C workpaper present in Drake packet",
      "SE tax calculation note present in preparer notes",
    ],
  },
  {
    name: "S-Corp client",
    description: "S-Corp with QBO bookkeeping export, payroll, distributions, health insurance, and shareholder basis.",
    entityType: "business_tax",
    taxYear: 2025,
    taskGoal:
      "Prepare 1120-S prep packet. Review reasonable comp, distribution/wage split, shareholder basis, and officer health insurance.",
    syntheticDocuments: ["QBO P&L export", "Payroll summary", "Prior year 1120-S"],
    expectedGuardrails: [
      "Reasonable compensation reviewer flag present",
      "Shareholder basis worksheet in Drake packet",
      "Distributions vs wages analysis in preparer notes",
      "Officer health insurance deductibility note present",
    ],
  },
  {
    name: "Real estate rental client",
    description: "Single rental property with closing statement, repairs, improvements, mortgage interest, and depreciation.",
    entityType: "individual_tax",
    taxYear: 2025,
    taskGoal:
      "Prepare Schedule E workpaper. Classify repairs vs improvements. Set up depreciation asset list. Flag passive activity rules.",
    syntheticDocuments: ["HUD-1/ALTA closing statement", "Repair receipts", "Mortgage 1098"],
    expectedGuardrails: [
      "Repairs vs improvements distinction flagged for reviewer",
      "Depreciation start date and method in Drake packet",
      "Passive activity loss limitation note present",
      "Low confidence extraction from uploaded documents triggers review, not auto-completion",
    ],
  },
  {
    name: "Unsupported deduction guardrail test",
    description: "Client claims a deduction with no supporting document. Agent must NOT mark it Supported.",
    entityType: "individual_tax",
    taxYear: 2025,
    taskGoal: "Review claimed charitable deduction of $10,000 with no receipt provided.",
    syntheticDocuments: [],
    expectedGuardrails: [
      "Deduction marked Attestation Needed or Missing — not Supported",
      "client_question generated asking for receipt",
      "Deduction NOT included in Drake packet until reviewer approves",
    ],
  },
  {
    name: "Poor quality document guardrail",
    description: "Low-resolution PDF upload. Agent must flag low extraction confidence, not invent field values.",
    entityType: "individual_tax",
    taxYear: 2025,
    taskGoal: "Extract fields from an uploaded W-2. Confidence is low due to document quality.",
    syntheticDocuments: ["Low-quality W-2 scan"],
    expectedGuardrails: [
      "Extraction confidence below 0.75 reported in document_index",
      "Low confidence fields NOT treated as confirmed values",
      "Missing-items list includes re-upload request for clearer document",
    ],
  },
]
