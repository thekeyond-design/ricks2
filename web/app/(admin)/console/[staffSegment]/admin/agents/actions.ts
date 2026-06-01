"use server"

import { revalidatePath } from "next/cache"
import { randomBytes } from "node:crypto"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { dispatchAgentRun } from "@/lib/agent-dispatch"
import { getStaffAccessRole } from "@/lib/staff-access"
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

export type AgentsActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string }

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

async function requireStaffAction(): Promise<
  | { ok: false; error: string }
  | { ok: true; supabase: Awaited<ReturnType<typeof createClient>>; userId: string }
> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { ok: false, error: "Not signed in. Refresh the page and try again." }
  }
  const access = await getStaffAccessRole(supabase, user)
  if (!access) {
    return { ok: false, error: "Staff access required for this action." }
  }
  return { ok: true, supabase, userId: user.id }
}

async function enqueueQuickAgentRun(opts: {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  clientId: string
  mode: QuickAgentMode
}): Promise<{ runId: string } | { error: string }> {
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
    clientProfile?.bookkeeping_mode === "quickbooks_partner" ? "quickbooks_partner" : "full_agent"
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

  if (error) return { error: error.message }
  if (!run) return { error: "Could not queue agent run." }
  return { runId: (run as { id: string }).id }
}

function revalidateAgents(clientId?: string) {
  revalidatePath(staffAdminPage("/agents"))
  if (clientId) revalidatePath(staffAdminPage(`/clients/${clientId}`))
}

export async function queueQuickAgentRun(formData: FormData): Promise<AgentsActionResult> {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const modeRaw = (formData.get("mode") as string | null)?.trim() ?? "tax"
  const mode: QuickAgentMode = modeRaw === "bookkeeping" || modeRaw === "advisory" ? modeRaw : "tax"
  if (!clientId) return { ok: false, error: "Select a client." }

  const gate = await requireStaffAction()
  if (!gate.ok) return gate

  const queued = await enqueueQuickAgentRun({
    supabase: gate.supabase,
    userId: gate.userId,
    clientId,
    mode,
  })

  if ("error" in queued) return { ok: false, error: queued.error }

  await dispatchAgentRun(queued.runId)
  revalidateAgents(clientId)

  const label = mode === "bookkeeping" ? "Bookkeeping" : mode === "advisory" ? "Advisory" : "Tax"
  return { ok: true, message: `${label} agent run queued.` }
}

export async function createTestAreaClient(formData: FormData): Promise<AgentsActionResult> {
  const fullName = (formData.get("fullName") as string | null)?.trim() ?? ""
  const entityName = (formData.get("entityName") as string | null)?.trim() || null
  const primaryState = ((formData.get("primaryState") as string | null)?.trim() ?? "NC").toUpperCase().slice(0, 2)
  const emailInput = (formData.get("email") as string | null)?.trim().toLowerCase() ?? ""

  if (fullName.length < 2) {
    return { ok: false, error: "Enter a full name (at least 2 characters)." }
  }

  const gate = await requireStaffAction()
  if (!gate.ok) return gate

  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
  } catch {
    return { ok: false, error: "Server missing Supabase service role for test clients." }
  }

  const fallbackEmail = `test+${slugifyToken(fullName)}-${Date.now()}@ricksaccounting.com`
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

  if (createUserError) {
    const msg = createUserError.message.toLowerCase()
    if (msg.includes("already") || msg.includes("registered")) {
      return { ok: false, error: "That email already has an account. Use a different email or pick an existing test client." }
    }
    return { ok: false, error: createUserError.message }
  }
  if (!authRow.user?.id) {
    return { ok: false, error: "Could not create auth user for test client." }
  }

  const profileId = authRow.user.id
  const { error: profileErr } = await admin.from("profiles").upsert({
    id: profileId,
    full_name: fullName,
    role: "client",
  } as never)
  if (profileErr) {
    return { ok: false, error: `Profile setup failed: ${profileErr.message}` }
  }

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

  if (createClientError) {
    return { ok: false, error: createClientError.message }
  }
  if (!createdClient) {
    return { ok: false, error: "Could not create client record." }
  }

  const clientId = (createdClient as { id: string }).id
  const currentTaxYear = new Date().getFullYear() - 1
  const { error: returnErr } = await admin.from("tax_returns").upsert(
    {
      client_id: clientId,
      tax_year: currentTaxYear,
      service_type: "individual_tax",
      status: "received",
    } as never,
    { onConflict: "client_id,tax_year,service_type" }
  )

  if (returnErr) {
    return { ok: false, error: `Client created but tax return setup failed: ${returnErr.message}` }
  }

  revalidateAgents(clientId)
  return {
    ok: true,
    message: `Test client “${fullName}” created. Refresh the Test Area lists if they do not appear yet.`,
  }
}

export async function uploadTestAreaDocument(formData: FormData): Promise<AgentsActionResult> {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const upload = formData.get("document")
  const file = upload instanceof File ? upload : null

  if (!clientId) return { ok: false, error: "Select a test client." }
  if (!file || file.size <= 0) return { ok: false, error: "Choose a file to upload." }
  if (file.size > MAX_TEST_UPLOAD_BYTES) {
    return { ok: false, error: "File is too large (max 15MB)." }
  }

  const mimeType = (file.type || "application/octet-stream").toLowerCase()
  if (!ALLOWED_TEST_UPLOAD_MIME.has(mimeType)) {
    return { ok: false, error: "File type not allowed for test uploads." }
  }

  const gate = await requireStaffAction()
  if (!gate.ok) return gate

  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
  } catch {
    return { ok: false, error: "Server missing Supabase service role for uploads." }
  }

  const { data: clientRow } = await admin
    .from("clients")
    .select("id, profile_id, entity_type")
    .eq("id", clientId)
    .maybeSingle()

  const target = (clientRow as { id?: string; profile_id?: string; entity_type?: string } | null) ?? null
  if (!target?.id || !target.profile_id) {
    return { ok: false, error: "Test client not found." }
  }
  if (target.entity_type !== "test_client") {
    return { ok: false, error: "Uploads in Test Area are limited to test_client records." }
  }

  const objectPath = `${target.profile_id}/test-area/${Date.now()}-${sanitizeStorageName(file.name)}`
  const { error: uploadError } = await admin.storage
    .from("client-documents")
    .upload(objectPath, file, { contentType: mimeType, upsert: false })

  if (uploadError) {
    return { ok: false, error: uploadError.message }
  }

  const { error: insertError } = await admin.from("documents").insert({
    client_id: clientId,
    file_name: file.name,
    file_path: objectPath,
    file_size: file.size,
    mime_type: mimeType,
    uploaded_by: gate.userId,
    scan_status: "clean",
  } as never)

  if (insertError) {
    await admin.storage.from("client-documents").remove([objectPath])
    return { ok: false, error: insertError.message }
  }

  revalidateAgents(clientId)
  return { ok: true, message: `Uploaded “${file.name}” for test client.` }
}
