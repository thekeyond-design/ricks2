"use server"

import { revalidatePath } from "next/cache"
import { randomBytes } from "node:crypto"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { dispatchAgentRun } from "@/lib/agent-dispatch"
import { staffAdminPage } from "@/lib/staff-console-path"

type QuickAgentMode = "tax" | "bookkeeping" | "advisory"
const MAX_TEST_UPLOAD_BYTES = 15 * 1024 * 1024
const ALLOWED_TEST_UPLOAD_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
])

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

function slugifyToken(value: string) {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return base || "test-client"
}

function sanitizeStorageName(fileName: string) {
  const safe = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96)
  return safe || "upload.bin"
}

async function enqueueQuickAgentRun(opts: {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  clientId: string
  mode: QuickAgentMode
}): Promise<string | null> {
  const { supabase, userId, clientId, mode } = opts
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
      .select("bookkeeping_mode, primary_state, filing_states, multi_state_filer, moved_this_year, entity_type")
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
    entity_type?: string | null
  } | null) ?? null
  const bookkeepingMode =
    clientProfile?.bookkeeping_mode === "quickbooks_partner"
      ? "quickbooks_partner"
      : "full_agent"
  const cfg = modeConfig(mode)
  const testArea = clientProfile?.entity_type === "test_client"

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
    test_area: testArea,
  }

  const { data: run, error } = await supabase
    .from("agent_runs")
    .insert({
      client_id: clientId,
      tax_return_id: tr?.id ?? null,
      requested_by: userId,
      status: "queued",
      agent_kind: cfg.agentKind,
      input_payload: payload,
    } as never)
    .select("id")
    .single()

  if (error || !run) return null
  return (run as { id: string }).id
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

  const runId = await enqueueQuickAgentRun({
    supabase,
    userId: user.id,
    clientId,
    mode,
  })

  if (runId) {
    await dispatchAgentRun(runId)
  }

  revalidatePath(staffAdminPage("/agents"))
  revalidatePath(staffAdminPage(`/clients/${clientId}`))
}

export async function createTestAreaClient(formData: FormData) {
  const fullName = (formData.get("fullName") as string | null)?.trim() ?? ""
  const entityName = (formData.get("entityName") as string | null)?.trim() || null
  const primaryState = ((formData.get("primaryState") as string | null)?.trim() ?? "NC").toUpperCase().slice(0, 2)
  const emailInput = (formData.get("email") as string | null)?.trim().toLowerCase() ?? ""

  if (fullName.length < 2) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const admin = createAdminClient()
  const fallbackEmail = `${slugifyToken(fullName)}-${Date.now()}@sandbox.ricks.local`
  const email = emailInput || fallbackEmail

  const { data: authRow, error: createUserError } = await admin.auth.admin.createUser({
    email,
    password: randomBytes(18).toString("base64url"),
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      role: "client",
      test_account: true,
    },
    app_metadata: {
      role: "client",
      test_account: true,
    },
  })
  if (createUserError || !authRow.user?.id) return

  const profileId = authRow.user.id
  await admin.from("profiles").upsert({
    id: profileId,
    full_name: fullName,
    role: "client",
  } as never)

  const { data: createdClient, error: createClientError } = await admin
    .from("clients")
    .insert({
      profile_id: profileId,
      entity_name: entityName,
      entity_type: "test_client",
      primary_state: primaryState,
      filing_states: [primaryState],
      multi_state_filer: false,
      moved_this_year: false,
      needs_bookkeeping: false,
      uses_quickbooks: false,
      bookkeeping_mode: "full_agent",
      onboarding_completed_at: new Date().toISOString(),
    } as never)
    .select("id")
    .single()

  if (createClientError || !createdClient) return
  const clientId = (createdClient as { id: string }).id

  const currentTaxYear = new Date().getFullYear() - 1
  await admin.from("tax_returns").upsert({
    client_id: clientId,
    tax_year: currentTaxYear,
    service_type: "individual_tax",
    status: "received",
  } as never, { onConflict: "client_id,tax_year,service_type" })

  revalidatePath(staffAdminPage("/agents"))
}

export async function uploadTestAreaDocument(formData: FormData) {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const upload = formData.get("document")
  const file = upload instanceof File ? upload : null
  if (!clientId || !file || file.size <= 0) return
  if (file.size > MAX_TEST_UPLOAD_BYTES) return

  const mimeType = (file.type || "application/octet-stream").toLowerCase()
  if (!ALLOWED_TEST_UPLOAD_MIME.has(mimeType)) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const admin = createAdminClient()
  const { data: clientRow } = await admin
    .from("clients")
    .select("id, profile_id, entity_type")
    .eq("id", clientId)
    .maybeSingle()

  const target = (clientRow as { id?: string; profile_id?: string; entity_type?: string } | null) ?? null
  if (!target?.id || !target.profile_id || target.entity_type !== "test_client") return

  const objectPath = `${target.profile_id}/test-area/${Date.now()}-${sanitizeStorageName(file.name)}`
  const { error: uploadError } = await admin.storage
    .from("client-documents")
    .upload(objectPath, file, { contentType: mimeType, upsert: false })
  if (uploadError) return

  const { error: insertError } = await admin.from("documents").insert({
    client_id: clientId,
    file_name: file.name,
    file_path: objectPath,
    file_size: file.size,
    mime_type: mimeType,
    uploaded_by: user.id,
    scan_status: "clean",
  } as never)

  if (insertError) {
    await admin.storage.from("client-documents").remove([objectPath])
    return
  }

  revalidatePath(staffAdminPage("/agents"))
  revalidatePath(staffAdminPage(`/clients/${clientId}`))
}
