import { ADMIN_AGENT_RUN_STATUS } from "@/lib/agent-run-status-copy"
import type { AgentRunStatus } from "@/types/database"

export function AgentRunStatusHelp({ status }: { status: AgentRunStatus }) {
  const copy = ADMIN_AGENT_RUN_STATUS[status]
  return (
    <div className="mt-1 text-xs text-muted-foreground">
      <p>{copy.meaning}</p>
      <p className="mt-0.5">
        <span className="font-medium text-foreground">Next: </span>
        {copy.nextStep}
      </p>
    </div>
  )
}
