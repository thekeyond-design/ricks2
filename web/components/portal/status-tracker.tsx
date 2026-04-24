import { CheckCircle, Circle, Clock } from "lucide-react"
import type { ReturnStatus } from "@/types/database"

const STAGES: { key: ReturnStatus; label: string; description: string }[] = [
  { key: "received",       label: "Received",       description: "We have your documents" },
  { key: "in_review",      label: "In Review",      description: "Your preparer is working on it" },
  { key: "ready_to_sign",  label: "Ready to Sign",  description: "Your return is complete" },
  { key: "filed",          label: "Filed",          description: "Submitted to the IRS" },
  { key: "complete",       label: "Complete",       description: "All done for this year" },
]

const STAGE_ORDER = STAGES.map((s) => s.key)

function getStageIndex(status: ReturnStatus) {
  // missing_items sits between received and in_review visually
  if (status === "missing_items") return 0.5
  return STAGE_ORDER.indexOf(status)
}

export function StatusTracker({ status }: { status: ReturnStatus }) {
  const currentIdx = getStageIndex(status)

  return (
    <div className="w-full">
      {status === "missing_items" && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center gap-2">
          <Clock className="w-4 h-4 shrink-0" />
          <span>We need a few more items before we can start your return. Check your messages.</span>
        </div>
      )}

      <div className="relative">
        {/* connector line */}
        <div className="absolute top-4 left-4 right-4 h-0.5 bg-border hidden sm:block" aria-hidden />
        <div
          className="absolute top-4 left-4 h-0.5 bg-gold hidden sm:block transition-all duration-500"
          style={{
            width: `calc(${(Math.min(currentIdx, STAGES.length - 1) / (STAGES.length - 1)) * 100}% - 2rem)`,
          }}
          aria-hidden
        />

        <ol className="relative grid grid-cols-1 sm:grid-cols-5 gap-4 sm:gap-2">
          {STAGES.map((stage, idx) => {
            const done    = idx < currentIdx
            const active  = idx === Math.floor(currentIdx) && status !== "missing_items"
            const pending = idx > currentIdx

            return (
              <li key={stage.key} className="flex sm:flex-col items-start sm:items-center gap-3 sm:gap-2">
                <div className="relative z-10 shrink-0">
                  {done ? (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold">
                      <CheckCircle className="w-5 h-5 text-white" />
                    </span>
                  ) : active ? (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold ring-4 ring-gold/20">
                      <span className="h-3 w-3 rounded-full bg-white" />
                    </span>
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-border bg-white">
                      <Circle className="w-4 h-4 text-muted-foreground/40" />
                    </span>
                  )}
                </div>
                <div className="sm:text-center">
                  <p className={`text-sm font-medium leading-tight ${pending ? "text-muted-foreground" : "text-foreground"}`}>
                    {stage.label}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block">{stage.description}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
