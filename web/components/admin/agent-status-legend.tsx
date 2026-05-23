import { ADMIN_AGENT_RUN_STATUS } from "@/lib/agent-run-status-copy"
import type { AgentRunStatus } from "@/types/database"

const ORDER: AgentRunStatus[] = [
  "queued",
  "running",
  "paused",
  "blocked",
  "completed",
  "approved",
  "rejected",
  "failed",
]

export function AgentStatusLegend() {
  return (
    <details className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium select-none">
        Agent run status guide
      </summary>
      <p className="mt-2 text-xs text-muted-foreground">
        Clients only see <strong>approved</strong> updates. Everything else stays in the admin
        folder until you publish.
      </p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {ORDER.map((status) => {
          const copy = ADMIN_AGENT_RUN_STATUS[status]
          return (
            <div key={status} className="rounded-md border border-border/60 bg-background p-3">
              <dt className="font-medium">{copy.label}</dt>
              <dd className="mt-1 text-muted-foreground">{copy.meaning}</dd>
              <dd className="mt-1 text-xs">
                <span className="font-medium text-foreground">Next: </span>
                {copy.nextStep}
              </dd>
              {copy.staffNote ? (
                <dd className="mt-1 text-xs text-amber-800 dark:text-amber-200">{copy.staffNote}</dd>
              ) : null}
            </div>
          )
        })}
      </dl>
    </details>
  )
}
