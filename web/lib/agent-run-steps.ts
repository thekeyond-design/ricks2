import type { StepperStep } from "@/components/admin/agent-run-stepper"

export function buildAgentRunSteps(
  output: Record<string, unknown> | null,
  errorMessage: string | null,
  rejectionReason: string | null
): StepperStep[] {
  const steps: StepperStep[] = []

  if (errorMessage) {
    steps.push({ label: "Automation run", detail: errorMessage, state: "error" })
    return steps
  }

  steps.push({ label: "Queued & executed pipeline", state: "success" })

  const next = Array.isArray(output?.recommended_next_steps)
    ? (output.recommended_next_steps as string[])
    : []
  for (const label of next) {
    steps.push({ label, state: "success" })
  }

  if (typeof output?.summary === "string" && output.summary.trim()) {
    steps.push({
      label: "Model summary",
      detail: output.summary,
      state: "success",
    })
  }

  if (rejectionReason) {
    steps.push({
      label: "Human review",
      detail: rejectionReason,
      state: "warning",
    })
  }

  if (steps.length <= 1) {
    steps.push({
      label: "Awaiting structured extraction in output",
      state: "pending",
    })
  }

  return steps
}
