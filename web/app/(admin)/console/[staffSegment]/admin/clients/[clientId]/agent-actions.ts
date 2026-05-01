"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { staffAdminPage } from "@/lib/staff-console-path"

function getServiceSummary(serviceType: string | null) {
  if (!serviceType) return "General advisory support"
  return serviceType.replaceAll("_", " ")
}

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

async function executeStubAgentPipeline(
  supabase: SupabaseServer,
  runId: string,
  clientId: string,
  taxReturnId: string | null,
  taxYear: number | null,
  serviceType: string | null
) {
  const [docsCountRes, returnRes] = await Promise.all([
    supabase.from("documents").select("id", { count: "exact", head: true }).eq("client_id", clientId),
    taxReturnId
      ? supabase.from("tax_returns").select("status, tax_year").eq("id", taxReturnId).eq("client_id", clientId).maybeSingle()
      : Promise.resolve({ data: null as { status: string; tax_year: number } | null }),
  ])

  const docCount = docsCountRes.count ?? 0
  const ret = returnRes.data as { status: string; tax_year: number } | null

  await supabase.from("agent_runs").update({ status: "running" } as never).eq("id", runId)

  await supabase
    .from("agent_runs")
    .update({
      status: "completed",
      output_payload: {
        summary: `Prepared a draft plan for ${getServiceSummary(serviceType)}. Intake snapshot: ${docCount} document(s) on file${
          ret?.status ? `; return status ${ret.status}` : ""
        }.`,
        intake_snapshot: {
          documentCount: docCount,
          linkedReturnStatus: ret?.status ?? null,
          linkedTaxYear: ret?.tax_year ?? taxYear,
        },
        recommended_next_steps: [
          "Validate all uploaded source documents",
          "Review missing item checklist against organizer responses",
          "Draft client-safe status message for review",
        ],
        draft_client_message:
          "We reviewed your intake and are preparing your return plan. We may request one or two additional documents shortly.",
      },
    } as never)
    .eq("id", runId)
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

  if (!clientId || !taskGoal) return

  const taxYear = Number.parseInt(taxYearRaw, 10)
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const latestIntake = await fetchLatestIntakeSnapshot(supabase, clientId)

  const { data: run, error } = await supabase
    .from("agent_runs")
    .insert({
      client_id: clientId,
      tax_return_id: taxReturnId,
      requested_by: user.id,
      status: "queued",
      input_payload: {
        taskGoal,
        priority,
        constraints,
        notes,
        taxYear: Number.isNaN(taxYear) ? null : taxYear,
        serviceType,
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

  const runId = (run as { id: string }).id

  await executeStubAgentPipeline(
    supabase,
    runId,
    clientId,
    taxReturnId,
    Number.isNaN(taxYear) ? null : taxYear,
    serviceType
  )

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  revalidatePath(staffAdminPage("/agents"))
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

  const { data: run, error } = await supabase
    .from("agent_runs")
    .insert({
      client_id: clientId,
      tax_return_id: pr.tax_return_id,
      requested_by: user.id,
      status: "queued",
      input_payload: input,
    } as never)
    .select("id")
    .single()

  if (error || !run) return

  const newId = (run as { id: string }).id

  await executeStubAgentPipeline(
    supabase,
    newId,
    clientId,
    pr.tax_return_id,
    Number.isNaN(taxYear) ? null : taxYear,
    serviceType
  )

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  revalidatePath(staffAdminPage("/agents"))
}
