/**
 * Central export for tool definitions used by the orchestrator (e.g. Vercel AI SDK / OpenAI).
 * Implement each tool in src/tools/ and register metadata here.
 */
export interface ToolDefinition {
  name: string
  description: string
}

export const toolRegistry: ToolDefinition[] = [
  {
    name: "get_intake_snapshot",
    description: "Counts documents and reads linked tax return status for a client/run.",
  },
  {
    name: "list_organizer_answers",
    description: "Loads organizer answers for a client and tax year.",
  },
  {
    name: "summarize_task_goal",
    description: "Parses staff task goal, constraints, and notes into structured work items.",
  },
]
