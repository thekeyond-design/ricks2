"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { dispatchAgentRun } from "@/lib/agent-dispatch"
import { staffAdminPage } from "@/lib/staff-console-path"

type SupabaseServer = Awaited<ReturnType<typeof createClient>>

async function fetchLatestIntakeSnapshot(supabase: SupabaseServer, clientId: string) {
  const { data } = await supabase
    .from("intake_snapshots")
    .select("id, staff_summary, situation_keys, created_at")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  return data as {
    id: string
    staff_summary: string
    situation_keys: string[]
    created_at: string
  } | null
}

async function fetchClientRunProfile(
  supabase: SupabaseServer,
  clientId: string
): Promise<{
  bookkeeping_mode: "quickbooks_partner" | "full_agent"
  primary_state: string | null
  filing_states: string[] | null
  multi_state_filer: boolean | null
  moved_this_year: boolean | null
  test_area: boolean
}> {
  const { data } = await supabase
    .from("clients")
    .select("bookkeeping_mode, primary_state, filing_states, multi_state_filer, moved_this_year, entity_type")
    .eq("id", clientId)
    .maybeSingle()

  const row = (data as {
    bookkeeping_mode?: string
    primary_state?: string | null
    filing_states?: string[] | null
    multi_state_filer?: boolean | null
    moved_this_year?: boolean | null
    entity_type?: string | null
  } | null) ?? null
  return {
    bookkeeping_mode: row?.bookkeeping_mode === "quickbooks_partner" ? "quickbooks_partner" : "full_agent",
    primary_state: row?.primary_state ?? null,
    filing_states: row?.filing_states ?? null,
    multi_state_filer: typeof row?.multi_state_filer === "boolean" ? row.multi_state_filer : null,
    moved_this_year: typeof row?.moved_this_year === "boolean" ? row.moved_this_year : null,
    test_area: row?.entity_type === "test_client",
  }
}

export async function queueAgentRun(formData: FormData) {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const taxReturnId = (formData.get("taxReturnId") as string | null)?.trim() || null
  const serviceType = (formData.get("serviceType") as string | null)?.trim() || null
  const taxYearRaw = (formData.get("taxYear") as string | null)?.trim() ?? ""
  const taskGoal = (formData.get("taskGoal") as string | null)?.trim() ?? ""
  const priority = (formData.get("priority") as string | null)?.trim() ?? "normal"
  const constraints = (formData.get("constraints") as string | null)?.trim() ?? ""
  const notes = (formData.get("notes") as string | null)?.trim() ?? ""
  const agentKind = ((formData.get("agentKind") as string | null)?.trim() ?? "tax") as
    | "tax"
    | "bookkeeping"
    | "advisory"
  const importBatchId = (formData.get("importBatchId") as string | null)?.trim() || null

  if (!clientId || !taskGoal) return

  const taxYear = Number.parseInt(taxYearRaw, 10)
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const [latestIntake, clientProfile] = await Promise.all([
    fetchLatestIntakeSnapshot(supabase, clientId),
    fetchClientRunProfile(supabase, clientId),
  ])

  const { data: run, error } = await supabase
    .from("agent_runs")
    .insert({
      client_id: clientId,
      tax_return_id: taxReturnId,
      requested_by: user.id,
      status: "queued",
      agent_kind: agentKind,
      input_payload: {
        agentKind,
        taskGoal,
        priority,
        constraints,
        notes,
        bookkeeping_mode: clientProfile.bookkeeping_mode,
        primary_state: clientProfile.primary_state,
        filing_states: clientProfile.filing_states,
        multi_state_filer: clientProfile.multi_state_filer,
        moved_this_year: clientProfile.moved_this_year,
        test_area: clientProfile.test_area,
        taxYear: Number.isNaN(taxYear) ? null : taxYear,
        serviceType,
        import_batch_id: importBatchId,
        latest_intake_snapshot: latestIntake
          ? {
              id: latestIntake.id,
              staff_summary: latestIntake.staff_summary,
              situation_keys: latestIntake.situation_keys,
              created_at: latestIntake.created_at,
            }
          : null,
      },
    } as never)
    .select("id")
    .single()

  if (error || !run) return

  await dispatchAgentRun((run as { id: string }).id)

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  revalidatePath(staffAdminPage("/agents"))
}

export async function updateClientBookkeepingMode(formData: FormData) {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const modeRaw = (formData.get("bookkeepingMode") as string | null)?.trim() ?? "full_agent"
  const mode = modeRaw === "quickbooks_partner" ? "quickbooks_partner" : "full_agent"
  if (!clientId) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  await supabase
    .from("clients")
    .update({ bookkeeping_mode: mode } as never)
    .eq("id", clientId)

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
}

export async function approveAgentRun(formData: FormData) {
  const runId = (formData.get("runId") as string | null)?.trim() ?? ""
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  if (!runId || !clientId) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { data: runData } = await supabase
    .from("agent_runs")
    .select("id, status, client_id, tax_return_id, output_payload")
    .eq("id", runId)
    .eq("client_id", clientId)
    .maybeSingle()

  const run = runData as {
    id: string
    status: "draft" | "queued" | "running" | "completed" | "failed" | "approved" | "rejected"
    client_id: string
    tax_return_id: string | null
    output_payload: Record<string, unknown> | null
  } | null

  if (!run || run.status === "approved") return
  if (run.status !== "completed") return

  const output = (run.output_payload ?? {}) as Record<string, unknown>
  const draftClientMessage =
    typeof output.draft_client_message === "string" ? output.draft_client_message.trim() : ""
  const summary = typeof output.summary === "string" ? output.summary.trim() : ""
  const recommendedSteps = Array.isArray(output.recommended_next_steps)
    ? (output.recommended_next_steps as string[]).filter((step) => typeof step === "string" && step.trim().length > 0)
    : []

  const clientSafeMessage =
    draftClientMessage ||
    summary ||
    "We completed an internal review and your file is moving forward. We will message if any additional items are needed."

  await supabase.from("messages").insert({
    client_id: run.client_id,
    tax_return_id: run.tax_return_id,
    sender_id: user.id,
    sender_role: "staff",
    body: clientSafeMessage,
  } as never)

  if (run.tax_return_id) {
    const { data: returnData } = await supabase
      .from("tax_returns")
      .select("internal_notes")
      .eq("id", run.tax_return_id)
      .maybeSingle()

    const existingNotes = ((returnData as { internal_notes: string | null } | null)?.internal_notes ?? "").trim()
    const stepsText = recommendedSteps.length
      ? `\n- ${recommendedSteps.join("\n- ")}`
      : "\n- No specific steps generated."
    const noteBlock =
      `[Agent Run Approved - ${new Date().toISOString()}]\n` +
      `Summary: ${summary || "No summary generated."}\n` +
      `Next Steps:${stepsText}`

    const mergedNotes = existingNotes ? `${existingNotes}\n\n${noteBlock}` : noteBlock

    await supabase
      .from("tax_returns")
      .update({ internal_notes: mergedNotes } as never)
      .eq("id", run.tax_return_id)
  }

  await supabase
    .from("agent_runs")
    .update({
      status: "approved",
      output_payload: {
        ...output,
        approved_at: new Date().toISOString(),
        approved_by: user.id,
        published_client_message: clientSafeMessage,
      },
    } as never)
    .eq("id", runId)

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  revalidatePath(staffAdminPage("/agents"))
  revalidatePath("/portal/messages")
  revalidatePath("/portal/dashboard")
}

export async function rejectAgentRun(formData: FormData) {
  const runId = (formData.get("runId") as string | null)?.trim() ?? ""
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const reason = (formData.get("reason") as string | null)?.trim() ?? ""

  if (!runId || !clientId) return

  const supabase = await createClient()
  const { data: existing } = await supabase
    .from("agent_runs")
    .select("output_payload")
    .eq("id", runId)
    .maybeSingle()

  const prev = (existing as { output_payload: Record<string, unknown> | null } | null)?.output_payload ?? {}

  await supabase
    .from("agent_runs")
    .update({
      status: "rejected",
      output_payload: {
        ...prev,
        rejected_at: new Date().toISOString(),
        rejection_reason: reason || "(no reason provided)",
      },
    } as never)
    .eq("id", runId)

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  revalidatePath(staffAdminPage("/agents"))
}

export async function rerunRejectedAgentRun(formData: FormData) {
  const runId = (formData.get("runId") as string | null)?.trim() ?? ""
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  if (!runId || !clientId) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { data: prevRun } = await supabase
    .from("agent_runs")
    .select("id, status, client_id, tax_return_id, input_payload")
    .eq("id", runId)
    .eq("client_id", clientId)
    .maybeSingle()

  const pr = prevRun as {
    status: string
    tax_return_id: string | null
    input_payload: Record<string, unknown>
  } | null

  if (!pr || pr.status !== "rejected") return

  const input: Record<string, unknown> = { ...pr.input_payload, retryOfRunId: runId }
  const prevGoal = typeof input.taskGoal === "string" ? input.taskGoal.trim() : ""
  input.taskGoal = prevGoal ? `${prevGoal} (retry)` : "Agent run (retry)"

  const taxYearRaw = input.taxYear
  const taxYear =
    typeof taxYearRaw === "number"
      ? taxYearRaw
      : Number.parseInt(typeof taxYearRaw === "string" ? taxYearRaw : "", 10)
  const serviceType = typeof input.serviceType === "string" ? input.serviceType : null

  const latestIntake = await fetchLatestIntakeSnapshot(supabase, clientId)
  if (latestIntake) {
    input.latest_intake_snapshot = {
      id: latestIntake.id,
      staff_summary: latestIntake.staff_summary,
      situation_keys: latestIntake.situation_keys,
      created_at: latestIntake.created_at,
    }
  }

  const agentKind = typeof input.agentKind === "string" ? input.agentKind : "tax"

  const { data: rerun, error } = await supabase
    .from("agent_runs")
    .insert({
      client_id: clientId,
      tax_return_id: pr.tax_return_id,
      requested_by: user.id,
      status: "queued",
      agent_kind: agentKind,
      input_payload: input,
    } as never)
    .select("id")
    .single()

  if (error || !rerun) return

  await dispatchAgentRun((rerun as { id: string }).id)

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  revalidatePath(staffAdminPage("/agents"))
}
