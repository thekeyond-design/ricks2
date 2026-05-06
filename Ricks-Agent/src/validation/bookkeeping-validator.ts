import type { ValidationResult } from "./input-validator.js"
import { SkewedInputError, FraudDetectedError } from "./input-validator.js"

export type TxRow = {
  row_index: number
  posted_on: string | null
  description: string | null
  amount: number | null
}

/**
 * Validates a transaction batch before the Bookkeeping Agent calls the LLM.
 *
 * Fraud (hard stop — any one signal triggers):
 *   - All amounts are identical across ≥10 rows
 *   - All descriptions are identical (non-empty) across ≥10 rows
 *   - ≥90% of amounts share one value across ≥10 rows
 *   - Transactions dated more than 60 days in the future
 *
 * Skewed (pause + notify — any one signal triggers):
 *   - Empty batch (0 transactions)
 *   - >40% of rows have no description
 *   - Any single transaction exceeds $500,000
 *   - Transaction date range spans more than 18 months
 *   - >85% of amounts are exact multiples of 100 (round-number fabrication)
 *
 * Returns a clean ValidationResult if all checks pass.
 */
export function validateBookkeepingBatch(txRows: TxRow[]): ValidationResult {
  const fraudSignals: string[] = []
  const fraudReasons: string[] = []

  // ─── FRAUD CHECKS ────────────────────────────────────────────────────────

  if (txRows.length >= 10) {
    const amounts = txRows.map((t) => t.amount).filter((a): a is number => a !== null)

    if (amounts.length >= 10) {
      const uniqueAmounts = new Set(amounts)

      // All amounts identical
      if (uniqueAmounts.size === 1) {
        fraudSignals.push("all_amounts_identical")
        fraudReasons.push(
          `All ${amounts.length} transaction amounts are identical ($${amounts[0]}) — clear fabrication pattern`
        )
      } else {
        // >90% share one value
        const topCount = Math.max(
          ...[...uniqueAmounts].map((v) => amounts.filter((a) => a === v).length)
        )
        if (topCount / amounts.length > 0.9) {
          fraudSignals.push("amounts_nearly_uniform")
          fraudReasons.push(
            `${Math.round((topCount / amounts.length) * 100)}% of transaction amounts share the same value — suspicious uniformity`
          )
        }
      }
    }

    // All non-empty descriptions identical
    const descs = txRows
      .map((t) => t.description?.trim())
      .filter((d): d is string => !!d && d.length > 0)

    if (descs.length >= 10) {
      const uniqueDescs = new Set(descs.map((d) => d.toLowerCase()))
      if (uniqueDescs.size === 1) {
        fraudSignals.push("all_descriptions_identical")
        fraudReasons.push(
          `All ${descs.length} transaction descriptions are identical ("${descs[0]}") — data was not legitimately sourced`
        )
      }
    }
  }

  // Future dates (>60 days out)
  const futureCutoff = Date.now() + 60 * 24 * 60 * 60 * 1000
  const futureRows = txRows.filter((t) => {
    if (!t.posted_on) return false
    const d = new Date(t.posted_on).getTime()
    return !isNaN(d) && d > futureCutoff
  })
  if (futureRows.length > 0) {
    fraudSignals.push("future_dates_detected")
    fraudReasons.push(
      `${futureRows.length} transaction(s) are dated more than 60 days in the future — backdating or fabrication suspected`
    )
  }

  if (fraudSignals.length > 0) {
    throw new FraudDetectedError({
      decision: "fraud",
      reasons: fraudReasons,
      signals: fraudSignals,
      checked_at: new Date().toISOString(),
    })
  }

  // ─── SKEWED CHECKS ───────────────────────────────────────────────────────

  const skewedSignals: string[] = []
  const skewedReasons: string[] = []

  if (txRows.length === 0) {
    skewedSignals.push("empty_batch")
    skewedReasons.push("Import batch contains zero transactions — nothing to process")
  }

  if (txRows.length > 0) {
    // High no-description rate
    const noDescCount = txRows.filter(
      (t) => !t.description || t.description.trim().length === 0
    ).length
    const noDescRate = noDescCount / txRows.length
    if (noDescRate > 0.4) {
      skewedSignals.push("high_no_description_rate")
      skewedReasons.push(
        `${Math.round(noDescRate * 100)}% of transactions have no description (threshold: 40%) — likely an incomplete export`
      )
    }

    // Large single transaction
    const largeOnes = txRows.filter((t) => t.amount !== null && Math.abs(t.amount) > 500_000)
    if (largeOnes.length > 0) {
      skewedSignals.push("large_single_transaction")
      skewedReasons.push(
        `${largeOnes.length} transaction(s) exceed $500,000 — requires staff verification before processing`
      )
    }

    // Date span >18 months
    const validDates = txRows
      .filter((t) => t.posted_on != null)
      .map((t) => new Date(t.posted_on!).getTime())
      .filter((d) => !isNaN(d))

    if (validDates.length >= 2) {
      const spanMonths = (Math.max(...validDates) - Math.min(...validDates)) / (1000 * 60 * 60 * 24 * 30)
      if (spanMonths > 18) {
        skewedSignals.push("excessive_date_span")
        skewedReasons.push(
          `Transaction dates span ${Math.round(spanMonths)} months — expected max 18 months per batch`
        )
      }
    }

    // Round-number pattern (>85% are exact multiples of 100)
    const amounts = txRows.map((t) => t.amount).filter((a): a is number => a !== null)
    if (amounts.length >= 5) {
      const roundCount = amounts.filter((a) => Math.abs(a) >= 100 && a % 100 === 0).length
      if (roundCount / amounts.length > 0.85) {
        skewedSignals.push("round_number_pattern")
        skewedReasons.push(
          `${Math.round((roundCount / amounts.length) * 100)}% of amounts are exact multiples of 100 — possible manual data entry or fabrication`
        )
      }
    }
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
