"use client"

import { Check, AlertTriangle, Circle } from "lucide-react"
import { cn } from "@/lib/utils"

export type StepperStep = {
  label: string
  detail?: string
  state: "success" | "warning" | "pending" | "error"
}

export function AgentRunStepper({ steps }: { steps: StepperStep[] }) {
  if (steps.length === 0) {
    return (
      <p className="text-sm text-slate-500">No structured steps recorded for this run. See Agent Logic for raw output.</p>
    )
  }

  return (
    <ol className="relative space-y-0 border-l border-slate-200 pl-6">
      {steps.map((step, i) => (
        <li key={i} className="relative pb-8 last:pb-0">
          <span
            className={cn(
              "absolute -left-[25px] flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white",
              step.state === "success" && "border-emerald-500 text-emerald-600",
              step.state === "warning" && "border-amber-500 text-amber-600",
              step.state === "error" && "border-rose-500 text-rose-600",
              step.state === "pending" && "border-slate-300 text-slate-400"
            )}
          >
            {step.state === "success" ? (
              <Check className="h-3 w-3" strokeWidth={2.5} />
            ) : step.state === "warning" || step.state === "error" ? (
              <AlertTriangle className="h-3 w-3" />
            ) : (
              <Circle className="h-2.5 w-2.5 fill-current" />
            )}
          </span>
          <p className="text-sm font-medium text-slate-900">{step.label}</p>
          {step.detail ? <p className="mt-0.5 text-xs text-slate-500">{step.detail}</p> : null}
        </li>
      ))}
    </ol>
  )
}
