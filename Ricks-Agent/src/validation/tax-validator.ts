import type { AgentRunInputPayload } from "../types/agent-run.js"
import type { ValidationResult } from "./input-validator.js"
import { SkewedInputError, FraudDetectedError } from "./input-validator.js"
import { validateBookkeepingBatch } from "./bookkeeping-validator.js"
import type { TxRow } from "./bookkeeping-validator.js"

type DocRow = { file_name: string; mime_type: string; scan_status: string }
type OrgAnswer = { question_key: string; answer: string }

/**
 * Validates tax agent inputs before the LLM is called.
 *
 * Runs in two stages:
 * 1. Delegates transaction-level checks to the Bookkeeping validator (if a batch was provided).
 * 2. Applies tax-specific plausibility and fraud checks.
 *
 * Fraud (hard stop — any one signal triggers):
 *   - Transaction fraud signals from bookkeeping validator
 *   - No documents but task references deductions ≥$50,000
 *
 * Skewed (pause + notify — any one signal triggers):
 *   - Transaction skewed signals from bookkeeping validator
 *   - Tax year is in the future or more than 7 years ago
 *   - No documents on file at all
 *   - Import batch provided but empty
 *   - >60% of organizer answers are blank
 *   - Task goal is missing or too brief
 */
export function validateTaxInput(opts: {
  txRows: TxRow[]
  docs: DocRow[]
  organizerAnswers: OrgAnswer[]
  input: AgentRunInputPayload
}): ValidationResult {
  const { txRows, docs, organizerAnswers, input } = opts

  const fraudSignals: string[] = []
  const fraudReasons: string[] = []
  const skewedSignals: string[] = []
  const skewedReasons: string[] = []

  // ─── TRANSACTION-LEVEL CHECKS (delegate to bookkeeping validator) ─────────

  if (txRows.length > 0) {
    try {
      validateBookkeepingBatch(txRows)
    } catch (e) {
      if (e instanceof FraudDetectedError) {
        fraudSignals.push(...e.result.signals.map((s) => `tx:${s}`))
        fraudReasons.push(...e.result.reasons.map((r) => `[transactions] ${r}`))
      } else if (e instanceof SkewedInputError) {
        skewedSignals.push(...e.result.signals.map((s) => `tx:${s}`))
        skewedReasons.push(...e.result.reasons.map((r) => `[transactions] ${r}`))
      }
    }
  }

  // ─── TAX FRAUD CHECKS ────────────────────────────────────────────────────

  // No docs + task references large dollar amounts ($50k+)
  if (docs.length === 0) {
    const combinedText = `${input.notes ?? ""} ${input.taskGoal ?? ""}`.toLowerCase()
    const largeAmountPattern = /\$\s*([5-9]\d{4,}|\d{6,})/
    if (largeAmountPattern.test(combinedText)) {
      fraudSignals.push("no_docs_large_amount_referenced")
      fraudReasons.push(
        "No documents are on file but the task references amounts ≥$50,000 — cannot proceed without supporting evidence"
      )
    }
  }

  // ─── TAX SKEWED CHECKS ───────────────────────────────────────────────────

  // Task goal missing or too brief
  if (!input.taskGoal || input.taskGoal.trim().length < 10) {
    skewedSignals.push("missing_task_goal")
    skewedReasons.push(
      "Task goal is missing or too brief — staff must provide a clear objective before the agent can proceed"
    )
  }

  // Tax year plausibility
  const currentYear = new Date().getFullYear()
  if (input.taxYear != null) {
    if (input.taxYear > currentYear) {
      skewedSignals.push("future_tax_year")
      skewedReasons.push(
        `Tax year ${input.taxYear} is in the future (current year: ${currentYear}) — likely a data entry error`
      )
    } else if (input.taxYear < currentYear - 7) {
      skewedSignals.push("old_tax_year")
      skewedReasons.push(
        `Tax year ${input.taxYear} is more than 7 years ago — requires staff review (amended return or audit situation)`
      )
    }
  }

  // No documents on file
  if (docs.length === 0) {
    skewedSignals.push("no_documents_on_file")
    skewedReasons.push(
      "No documents are on file — tax processing requires at least one income or identity document"
    )
  }

  // Import batch specified but empty
  if (input.import_batch_id && txRows.length === 0) {
    skewedSignals.push("empty_import_batch")
    skewedReasons.push(
      "An import batch was specified but contains zero transactions — batch may have failed to parse"
    )
  }

  // Organizer answers significantly incomplete
  if (organizerAnswers.length > 0) {
    const emptyCount = organizerAnswers.filter(
      (a) => !a.answer || a.answer.trim().length < 2
    ).length
    const emptyRate = emptyCount / organizerAnswers.length
    if (emptyRate > 0.6) {
      skewedSignals.push("incomplete_organizer_answers")
      skewedReasons.push(
        `${Math.round(emptyRate * 100)}% of organizer answers are blank — client intake is significantly incomplete`
      )
    }
  }

  // ─── DECISION ────────────────────────────────────────────────────────────

  if (fraudSignals.length > 0) {
    throw new FraudDetectedError({
      decision: "fraud",
      reasons: fraudReasons,
      signals: fraudSignals,
      checked_at: new Date().toISOString(),
    })
  }

  if (skewedSignals.length > 0) {
    throw new SkewedInputError({
      decision: "skewed",
      reasons: skewedReasons,
      signals: skewedSignals,
      checked_at: new Date().toISOString(),
    })
  }

  return {
    decision: "clean",
    reasons: [],
    signals: [],
    checked_at: new Date().toISOString(),
  }
}
