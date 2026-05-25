"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { staffAdminPage } from "@/lib/staff-console-path"

type QuickAgentMode = "tax" | "bookkeeping" | "advisory"

function modeConfig(mode: QuickAgentMode) {
  if (mode === "bookkeeping") {
    return {
      agentKind: "bookkeeping" as const,
      taskGoal: "Review bookkeeping transactions and highlight follow-up items.",
    }
  }
  if (mode === "advisory") {
    return {
      agentKind: "advisory" as const,
      taskGoal: "Run advisory planning review and produce client-safe recommendations.",
    }
  }
  return {
    agentKind: "tax" as const,
    taskGoal: "Run tax prep review and produce next-step checklist.",
  }
}

function defaultServiceType(mode: QuickAgentMode) {
  if (mode === "bookkeeping") return "bookkeeping"
  if (mode === "advisory") return "advisory"
  return "tax_prep"
}

export async function queueQuickAgentRun(formData: FormData) {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const modeRaw = (formData.get("mode") as string | null)?.trim() ?? "tax"
  const mode: QuickAgentMode = modeRaw === "bookkeeping" || modeRaw === "advisory" ? modeRaw : "tax"
  if (!clientId) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const [{ data: taxReturn }, { data: clientRow }] = await Promise.all([
    supabase
      .from("tax_returns")
      .select("id, tax_year, service_type")
      .eq("client_id", clientId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("clients")
      .select("bookkeeping_mode, primary_state, filing_states, multi_state_filer, moved_this_year")
      .eq("id", clientId)
      .maybeSingle(),
  ])

  const tr = (taxReturn as { id?: string; tax_year?: number; service_type?: string } | null) ?? null
  const clientProfile = (clientRow as {
    bookkeeping_mode?: string
    primary_state?: string | null
    filing_states?: string[] | null
    multi_state_filer?: boolean | null
    moved_this_year?: boolean | null
  } | null) ?? null
  const bookkeepingMode =
    clientProfile?.bookkeeping_mode === "quickbooks_partner"
      ? "quickbooks_partner"
      : "full_agent"
  const cfg = modeConfig(mode)

  const payload = {
    agentKind: cfg.agentKind,
    taskGoal: cfg.taskGoal,
    priority: "normal",
    constraints: "Client-safe summary only after staff approval.",
    notes: "",
    bookkeeping_mode: bookkeepingMode,
    primary_state: clientProfile?.primary_state ?? null,
    filing_states: clientProfile?.filing_states ?? null,
    multi_state_filer:
      typeof clientProfile?.multi_state_filer === "boolean" ? clientProfile.multi_state_filer : null,
    moved_this_year:
      typeof clientProfile?.moved_this_year === "boolean" ? clientProfile.moved_this_year : null,
    taxYear: tr?.tax_year ?? null,
    serviceType: tr?.service_type ?? defaultServiceType(mode),
    import_batch_id: null,
    quick_mode: mode,
  }

  await supabase.from("agent_runs").insert({
    client_id: clientId,
    tax_return_id: tr?.id ?? null,
    requested_by: user.id,
    status: "queued",
    agent_kind: cfg.agentKind,
    input_payload: payload,
  } as never)

  revalidatePath(staffAdminPage("/agents"))
  revalidatePath(staffAdminPage(`/clients/${clientId}`))
}
