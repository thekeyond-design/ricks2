/**
 * Seeds a sandbox Auth user + client row and inserts a queued agent_runs row.
 * Uses SUPABASE_SERVICE_ROLE_KEY from .env (same as the worker).
 *
 * Usage:
 *   npx tsx scripts/seed-demo-queue.ts --staff-email=you@example.com
 *   npx tsx scripts/seed-demo-queue.ts --staff-email=you@example.com --kind=bookkeeping --task="Classify Q1 bank CSV"
 */
import { config as loadDotenv } from "dotenv"
import { createClient } from "@supabase/supabase-js"

loadDotenv()

const DEMO_CLIENT_EMAIL = "ricks-sandbox-client@local.dev"
const DEMO_CLIENT_PASSWORD =
  process.env.SANDBOX_CLIENT_PASSWORD ?? "SandboxClientChangeMe123!"

type AgentKind = "tax" | "bookkeeping" | "advisory"
type BookkeepingMode = "quickbooks_partner" | "full_agent"

function arg(name: string): string | undefined {
  const prefix = `--${name}=`
  const raw = process.argv.find((a) => a.startsWith(prefix))
  return raw?.slice(prefix.length)?.trim() || undefined
}

async function profileIdForEmail(auth: ReturnType<typeof createClient>["auth"]["admin"], email: string) {
  const normalized = email.toLowerCase()
  let page = 1
  const perPage = 200
  for (;;) {
    const { data, error } = await auth.listUsers({ page, perPage })
    if (error) throw error
    const match = data.users.find((u) => u.email?.toLowerCase() === normalized)
    if (match) return match.id as string
    if (data.users.length < perPage) break
    page += 1
  }
  return null
}

async function main() {
  const url = process.env.SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  const staffEmail = arg("staff-email")
  const taskGoal =
    arg("task")?.trim() ||
    "Demo run — summarize intake and list recommended next steps for the client."
  const kind = (arg("kind")?.toLowerCase() as AgentKind) || "tax"
  const bookkeepingMode = (arg("bookkeeping-mode")?.toLowerCase() as BookkeepingMode) || "full_agent"
  if (kind !== "tax" && kind !== "bookkeeping" && kind !== "advisory") {
    console.error("--kind must be tax, bookkeeping, or advisory")
    process.exit(1)
  }
  if (bookkeepingMode !== "quickbooks_partner" && bookkeepingMode !== "full_agent") {
    console.error("--bookkeeping-mode must be quickbooks_partner or full_agent")
    process.exit(1)
  }

  if (!url || !key) {
    console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Ricks-Agent/.env")
    process.exit(1)
  }
  if (!staffEmail) {
    console.error(
      "Usage: npx tsx scripts/seed-demo-queue.ts --staff-email=YOUR_STAFF_LOGIN_EMAIL [--kind=tax|bookkeeping|advisory] [--bookkeeping-mode=quickbooks_partner|full_agent] [--task=\"...\"]"
    )
    process.exit(1)
  }

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

  const staffId = await profileIdForEmail(supabase.auth.admin, staffEmail)
  if (!staffId) {
    console.error(`No Auth user found with email: ${staffEmail}`)
    process.exit(1)
  }

  const { data: staffProfile, error: staffProfErr } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", staffId)
    .maybeSingle()

  if (staffProfErr) throw staffProfErr
  if (!staffProfile || !["staff", "admin"].includes((staffProfile as { role: string }).role)) {
    console.error("That user is not staff or admin in public.profiles.")
    process.exit(1)
  }

  let clientUserId = await profileIdForEmail(supabase.auth.admin, DEMO_CLIENT_EMAIL)

  if (!clientUserId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: DEMO_CLIENT_EMAIL,
      password: DEMO_CLIENT_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: "Rick's Sandbox Client", role: "client" },
    })
    if (error) throw error
    clientUserId = data.user.id
  }

  const { data: existingClient, error: findClientErr } = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", clientUserId)
    .maybeSingle()

  if (findClientErr) throw findClientErr

  let clientId: string
  if (existingClient && typeof (existingClient as { id: string }).id === "string") {
    clientId = (existingClient as { id: string }).id
    console.log(`Using existing client row: ${clientId}`)
  } else {
    const { data: inserted, error: insErr } = await supabase
      .from("clients")
      .insert({
        profile_id: clientUserId,
        entity_name: "Sandbox Client LLC",
        entity_type: "llc",
        primary_state: "NC",
      } as never)
      .select("id")
      .single()

    if (insErr) throw insErr
    clientId = (inserted as { id: string }).id
    console.log(`Created client row: ${clientId}`)
  }

  await supabase
    .from("clients")
    .update({
      bookkeeping_mode: bookkeepingMode,
      primary_state: "NC",
      filing_states: ["NC"],
      multi_state_filer: false,
      moved_this_year: false,
    } as never)
    .eq("id", clientId)

  const { data: run, error: runErr } = await supabase
    .from("agent_runs")
    .insert({
      client_id: clientId,
      tax_return_id: null,
      requested_by: staffId,
      status: "queued",
      agent_kind: kind,
      input_payload: {
        agentKind: kind,
        bookkeeping_mode: bookkeepingMode,
        primary_state: "NC",
        filing_states: ["NC"],
        multi_state_filer: false,
        moved_this_year: false,
        taskGoal,
        priority: "normal",
        constraints: "",
        notes: "Seeded via scripts/seed-demo-queue.ts",
        taxYear: new Date().getFullYear() - 1,
        serviceType: kind === "bookkeeping" ? "bookkeeping" : kind === "advisory" ? "advisory" : "individual_tax",
        import_batch_id: null,
        latest_intake_snapshot: null,
      },
    } as never)
    .select("id")
    .single()

  if (runErr) throw runErr

  const runId = (run as { id: string }).id
  console.log("")
  console.log("Queued agent run:", runId)
  console.log("Client id (for admin URL):", clientId)
  console.log("Bookkeeping mode:", bookkeepingMode)
  console.log(`Sandbox login: ${DEMO_CLIENT_EMAIL} / (see SANDBOX_CLIENT_PASSWORD or default in script)`)
  console.log("Ensure the Ricks-Agent worker is running locally or on Railway (one poller only).")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
