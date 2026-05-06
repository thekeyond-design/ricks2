/**
 * Input gate types and error classes for the agent validation layer.
 *
 * Decision flow:
 *   clean  → proceed to LLM normally
 *   skewed → throw SkewedInputError → processAgentRun sets status='paused', notifies staff
 *   fraud  → throw FraudDetectedError → processAgentRun sets status='blocked', alerts firm
 */

export type InputGateDecision = "clean" | "skewed" | "fraud"

export interface ValidationResult {
  decision: InputGateDecision
  /** Human-readable explanation of each issue found. Shown to staff. */
  reasons: string[]
  /** Machine-readable signal identifiers for logging and deduplication. */
  signals: string[]
  checked_at: string
}

/**
 * Thrown when input data is anomalous but not definitively fraudulent.
 * The agent run is paused and staff are notified to review before continuing.
 */
export class SkewedInputError extends Error {
  readonly result: ValidationResult

  constructor(result: ValidationResult) {
    super("Input quality check failed: skewed data detected — run paused for staff review")
    this.name = "SkewedInputError"
    this.result = result
  }
}

/**
 * Thrown when fraud signals are detected in the input.
 * The agent run is hard-stopped. No LLM call is made.
 * A permanent client_flags record is written and the firm is alerted.
 */
export class FraudDetectedError extends Error {
  readonly result: ValidationResult

  constructor(result: ValidationResult) {
    super("Input rejected: fraud signals detected — run blocked")
    this.name = "FraudDetectedError"
    this.result = result
  }
}
