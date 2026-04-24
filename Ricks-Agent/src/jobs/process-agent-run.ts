import type { SupabaseClient } from "@supabase/supabase-js"
import type { AgentRunInputPayload, AgentRunOutputPayload } from "../types/agent-run.js"
import { getIntakeSnapshot } from "../tools/intake-snapshot.js"

function serviceSummary(serviceType: string | null | undefined) {
  if (!serviceType) return "General advisory support"
  return serviceType.replaceAll("_", " ")
}

/**
 * Executes one agent run: replace stub logic with LLM + tool loop.
 * Must keep `agent_runs` status transitions compatible with the Next.js admin UI.
 */
export async function processAgentRun(
  supabase: SupabaseClient,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  input: AgentRunInputPayload
): Promise<void> {
  const taxYear =
    typeof input.taxYear === "number" && !Number.isNaN(input.taxYear) ? input.taxYear : null

  await supabase.from("agent_runs").update({ status: "running" }).eq("id", runId)

  try {
    const snapshot = await getIntakeSnapshot(supabase, clientId, taxReturnId)

    const output: AgentRunOutputPayload = {
      summary: `Prepared a draft plan for ${serviceSummary(input.serviceType)}. Intake snapshot: ${snapshot.documentCount} document(s) on file${
        snapshot.linkedReturnStatus ? `; return status ${snapshot.linkedReturnStatus}` : ""
      }.`,
      intake_snapshot: {
        documentCount: snapshot.documentCount,
        linkedReturnStatus: snapshot.linkedReturnStatus,
        linkedTaxYear: snapshot.linkedTaxYear ?? taxYear,
      },
      recommended_next_steps: [
        "Validate all uploaded source documents",
        "Review missing item checklist against organizer responses",
        "Draft client-safe status message for review",
      ],
      draft_client_message:
        "We reviewed your intake and are preparing your return plan. We may request one or two additional documents shortly.",
    }

    await supabase
      .from("agent_runs")
      .update({
        status: "completed",
        output_payload: output as unknown as Record<string, unknown>,
        error_message: null,
      })
      .eq("id", runId)
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    await supabase
      .from("agent_runs")
      .update({
        status: "failed",
        error_message: message,
      })
      .eq("id", runId)
  }
}
