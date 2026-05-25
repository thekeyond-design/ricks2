import { z } from "zod"

export const ClassifiedTransactionSchema = z.object({
  row_index: z.number().int(),
  posted_on: z.string().nullable(),
  description: z.string().nullable(),
  amount: z.number().nullable(),
  suggested_category: z.string(),
  confidence: z.number().min(0).max(1),
  rationale: z.string(),
  risk_level: z.enum(["low", "medium", "high"]).default("low"),
  evidence_status: z.enum(["supported", "needs_review", "missing"]).default("supported"),
  is_duplicate_candidate: z.boolean().default(false),
  client_question: z.string().nullable().optional(),
})

export type ClassifiedTransaction = z.infer<typeof ClassifiedTransactionSchema>

export const BookkeepingClassificationOutputSchema = z.object({
  agentKind: z.literal("bookkeeping"),
  operating_mode: z.enum(["quickbooks_partner", "full_agent"]).optional(),
  classified_transactions: z.array(ClassifiedTransactionSchema),
  flagged_items: z.array(z.object({
    row_index: z.number().int(),
    reason: z.string(),
    suggested_action: z.string(),
  })),
  duplicate_candidates: z.array(z.object({
    row_indices: z.array(z.number().int()),
    reason: z.string(),
  })),
  classified_count: z.number().int(),
  flagged_count: z.number().int(),
  low_confidence_count: z.number().int(),
  summary: z.string(),
  budget_summary: z
    .object({
      monthly_target_revenue: z.number().nullable(),
      projected_monthly_spend: z.number().nullable(),
      projected_monthly_net: z.number().nullable(),
      variance_to_target: z.number().nullable(),
      recommendations: z.array(z.string()).default([]),
    })
    .optional(),
  recommended_next_steps: z.array(z.string()),
  export_ready: z.boolean(),
  draft_client_message: z.string().optional(),
})

export type BookkeepingClassificationOutput = z.infer<typeof BookkeepingClassificationOutputSchema>
