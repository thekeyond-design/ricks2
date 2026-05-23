import { CLIENT_RETURN_STATUS } from "@/lib/agent-run-status-copy"
import type { ReturnStatus } from "@/types/database"

const ORDER: ReturnStatus[] = [
  "received",
  "missing_items",
  "in_review",
  "ready_to_sign",
  "filed",
  "complete",
]

type Props = {
  current?: ReturnStatus
}

export function PortalReturnStatusLegend({ current }: Props) {
  return (
    <details className="rounded-xl border border-border bg-card px-4 py-3 text-sm shadow-sm">
      <summary className="cursor-pointer font-medium select-none">
        What does each return status mean?
      </summary>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {ORDER.map((status) => {
          const copy = CLIENT_RETURN_STATUS[status]
          const isCurrent = current === status
          return (
            <div
              key={status}
              className={`rounded-lg border p-3 ${
                isCurrent ? "border-gold/50 bg-gold-pale/40" : "border-border/60 bg-muted/20"
              }`}
            >
              <dt className="font-medium text-foreground">
                {copy.label}
                {isCurrent ? (
                  <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-gold">
                    You are here
                  </span>
                ) : null}
              </dt>
              <dd className="mt-1 text-muted-foreground">{copy.hint}</dd>
            </div>
          )
        })}
      </dl>
      <p className="mt-4 text-xs text-muted-foreground">
        Advisor-reviewed co-pilot summaries appear under Latest update only after staff approval — not
        while a draft is still internal.
      </p>
    </details>
  )
}
