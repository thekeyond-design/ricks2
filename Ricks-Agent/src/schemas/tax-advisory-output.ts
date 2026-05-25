import { z } from "zod"

const RecommendationSchema = z.object({
  recommendation: z.string(),
  why_it_matters: z.string(),
  potential_tax_impact: z.string(),
  required_documents: z.array(z.string()).default([]),
  risk_level: z.enum(["low", "medium", "high"]),
  confidence_score: z.number().min(0).max(100),
  human_review_required: z.boolean().default(true),
  implementation_steps: z.array(z.string()).default([]),
})

export const TaxAdvisoryOutputSchema = z.object({
  agentKind: z.literal("advisory"),
  advisory_category: z.enum([
    "individual_tax_savings",
    "small_business_owner",
    "real_estate",
    "irs_notice",
    "insurance_estate",
  ]),
  summary: z.string(),
  potential_savings_areas: z.array(z.string()).default([]),
  risk_flags: z.array(z.string()).default([]),
  missing_items: z.array(z.string()).default([]),
  recommended_actions: z.array(RecommendationSchema).default([]),
  budget_recommendations: z.array(z.string()).default([]),
  recommended_next_steps: z.array(z.string()).default([]),
  insurance_review_needed: z.boolean().default(false),
  estate_planning_review_needed: z.boolean().default(false),
  retirement_strategy_needed: z.boolean().default(false),
  entity_review_needed: z.boolean().default(false),
  human_review_required: z.literal(true),
  confidence_score: z.number().min(0).max(100),
  assumptions: z.array(z.string()).default([]),
  advisor_notes: z.string().default(""),
  draft_client_message: z.string().optional(),
})

export type TaxAdvisoryOutput = z.infer<typeof TaxAdvisoryOutputSchema>
