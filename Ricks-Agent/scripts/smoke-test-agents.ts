/**
 * End-to-end smoke test for bookkeeping, tax, and advisory agents.
 *
 * What it does:
 * 1) Ensures sandbox client + minimum fixture data exists
 * 2) Queues one run per agent kind
 * 3) Processes each run immediately via processAgentRun
 * 4) Prints final status summary
 *
 * Usage:
 *   npx tsx scripts/smoke-test-agents.ts --staff-email=you@example.com
 */
import { createHash } from "node:crypto"
import { loadEnv } from "../src/config/env.js"
import { createServiceSupabase } from "../src/supabase/service-client.js"
import { processAgentRun } from "../src/jobs/process-agent-run.js"
import type { AgentKind, AgentRunInputPayload } from "../src/types/agent-run.js"

const DEMO_CLIENT_EMAIL = "ricks-sandbox-client@local.dev"
const DEMO_CLIENT_PASSWORD =
  process.env.SANDBOX_CLIENT_PASSWORD ?? "SandboxClientChangeMe123!"

function arg(name: string): string | undefined {
  const prefix = `--${name}=`
  const raw = process.argv.find((a) => a.startsWith(prefix))
  return raw?.slice(prefix.length)?.trim() || undefined
}

async function profileIdForEmail(
  authAdmin: ReturnType<typeof createServiceSupabase>["auth"]["admin"],
  email: string
) {
  const normalized = email.toLowerCase()
  let page = 1
  const perPage = 200
  for (;;) {
    const { data, error } = await authAdmin.listUsers({ page, perPage })
    if (error) throw error
    const match = data.users.find((u) => u.email?.toLowerCase() === normalized)
    if (match) return match.id
    if (data.users.length < perPage) break
    page += 1
  }
  return null
}

function sampleTransactions() {
  const now = new Date()
  const base = [
    ["Office Depot", -142.37],
    ["Payroll ADP", -4320.11],
    ["Client Invoice 8812", 3900.0],
    ["AWS Hosting", -221.44],
    ["Uber Business", -47.81],
    ["Insurance Premium", -388.5],
    ["Client Invoice 8813", 2750.0],
    ["Utilities Duke Energy", -265.2],
    ["Stripe Payout", 1290.33],
    ["Software Subscription", -69.0],
    ["Marketing Meta Ads", -503.22],
    ["Rent Payment", -2100.0],
  ] as const
  return base.map(([description, amount], idx) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (idx + 5))
    return {
      row_index: idx + 1,
      posted_on: d.toISOString().slice(0, 10),
      description,
      amount,
      raw: { source: "smoke_test" },
    }
  })
}

async function ensureSandboxClientAndStaff(
  supabase: ReturnType<typeof createServiceSupabase>,
  staffEmail: string
) {
  const staffId = await profileIdForEmail(supabase.auth.admin, staffEmail)
  if (!staffId) throw new Error(`No auth user found for staff email: ${staffEmail}`)

  const { data: staffProfile, error: staffProfileErr } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", staffId)
    .maybeSingle()
  if (staffProfileErr) throw staffProfileErr
  if (!staffProfile || !["staff", "admin"].includes((staffProfile as { role: string }).role)) {
    throw new Error(`User ${staffEmail} is not staff/admin in profiles`)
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

  const { data: existingClient, error: clientErr } = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", clientUserId)
    .maybeSingle()
  if (clientErr) throw clientErr

  let clientId: string
  if (existingClient?.id) {
    clientId = existingClient.id as string
  } else {
    const { data: inserted, error: insertErr } = await supabase
      .from("clients")
      .insert({
        profile_id: clientUserId,
        entity_name: "Sandbox Client LLC",
        entity_type: "llc",
        primary_state: "NC",
      } as never)
      .select("id")
      .single()
    if (insertErr || !inserted) throw insertErr ?? new Error("Failed to create client")
    clientId = (inserted as { id: string }).id
  }

  return { staffId, clientId }
}

async function ensureFixtures(
  supabase: ReturnType<typeof createServiceSupabase>,
  opts: { clientId: string; staffId: string }
) {
  const { clientId, staffId } = opts
  const taxYear = new Date().getFullYear() - 1

  const { data: taxReturnExisting } = await supabase
    .from("tax_returns")
    .select("id")
    .eq("client_id", clientId)
    .eq("tax_year", taxYear)
    .eq("service_type", "individual_tax")
    .maybeSingle()

  const taxReturnId =
    (taxReturnExisting as { id: string } | null)?.id ??
    (
      await supabase
        .from("tax_returns")
        .insert({
          client_id: clientId,
          tax_year: taxYear,
          service_type: "individual_tax",
          status: "received",
        } as never)
        .select("id")
        .single()
    ).data?.id

  if (!taxReturnId) throw new Error("Unable to ensure tax return fixture")

  // Ensure at least one document exists so tax agent does not pause on no_documents_on_file.
  const { data: existingDoc } = await supabase
    .from("documents")
    .select("id")
    .eq("client_id", clientId)
    .limit(1)
    .maybeSingle()
  if (!existingDoc) {
    const stamp = Date.now()
    const { error: docErr } = await supabase.from("documents").insert({
      client_id: clientId,
      tax_return_id: taxReturnId,
      file_name: `smoke-tax-doc-${stamp}.pdf`,
      file_path: `smoke/${clientId}/smoke-tax-doc-${stamp}.pdf`,
      file_size: 2048,
      mime_type: "application/pdf",
      uploaded_by: staffId,
      scan_status: "clean",
    } as never)
    if (docErr) throw docErr
  }

  // Fresh import batch + normalized tx for bookkeeping and tax.
  const tx = sampleTransactions()
  const rawCsv = ["date,description,amount", ...tx.map((r) => `${r.posted_on},\"${r.description}\",${r.amount}`)].join(
    "\n"
  )
  const contentHash = createHash("sha256").update(rawCsv).digest("hex")

  const { data: batch, error: batchErr } = await supabase
    .from("import_batches")
    .insert({
      client_id: clientId,
      agent_run_id: null,
      agent_kind: "bookkeeping",
      tax_return_id: taxReturnId,
      label: "smoke-test-batch",
      source_filename: "smoke-transactions.csv",
      content_hash: contentHash,
      raw_csv: rawCsv,
      metadata: { source: "smoke-test-agents" },
      created_by: staffId,
    } as never)
    .select("id")
    .single()
  if (batchErr || !batch) throw batchErr ?? new Error("Failed to create import batch")
  const importBatchId = (batch as { id: string }).id

  const txRows = tx.map((r) => ({ ...r, import_batch_id: importBatchId }))
  const { error: txErr } = await supabase.from("normalized_transactions").insert(txRows as never)
  if (txErr) throw txErr

  // Set a deterministic mode for the smoke run.
  await supabase
    .from("clients")
    .update({
      bookkeeping_mode: "quickbooks_partner",
      primary_state: "NC",
      filing_states: ["NC"],
      multi_state_filer: false,
      moved_this_year: false,
    } as never)
    .eq("id", clientId)

  return { taxYear, taxReturnId: taxReturnId as string, importBatchId }
}

async function queueRun(
  supabase: ReturnType<typeof createServiceSupabase>,
  opts: {
    clientId: string
    taxReturnId: string
    staffId: string
    kind: AgentKind
    input: AgentRunInputPayload
  }
) {
  const { clientId, taxReturnId, staffId, kind, input } = opts
  const { data: run, error } = await supabase
    .from("agent_runs")
    .insert({
      client_id: clientId,
      tax_return_id: taxReturnId,
      requested_by: staffId,
      status: "queued",
      agent_kind: kind,
      input_payload: input,
    } as never)
    .select("id, client_id, tax_return_id, input_payload")
    .single()
  if (error || !run) throw error ?? new Error("Failed to queue run")
  return run as {
    id: string
    client_id: string
    tax_return_id: string | null
    input_payload: AgentRunInputPayload
  }
}

async function processAndReport(
  supabase: ReturnType<typeof createServiceSupabase>,
  env: ReturnType<typeof loadEnv>,
  run: { id: string; client_id: string; tax_return_id: string | null; input_payload: AgentRunInputPayload }
) {
  await processAgentRun(supabase, env, run.id, run.client_id, run.tax_return_id, run.input_payload)
  const { data, error } = await supabase
    .from("agent_runs")
    .select("id, agent_kind, status, error_message, output_payload")
    .eq("id", run.id)
    .single()
  if (error || !data) throw error ?? new Error("Unable to read processed run")
  const output = (data as { output_payload?: Record<string, unknown> }).output_payload ?? {}
  return {
    id: (data as { id: string }).id,
    kind: (data as { agent_kind: AgentKind }).agent_kind,
    status: (data as { status: string }).status,
    error: (data as { error_message: string | null }).error_message,
    summary: typeof output.summary === "string" ? output.summary : null,
    exports: Array.isArray(output.export_artifact_ids) ? output.export_artifact_ids.length : 0,
  }
}

async function main() {
  const staffEmail = arg("staff-email")
  if (!staffEmail) {
    console.error("Usage: npx tsx scripts/smoke-test-agents.ts --staff-email=YOUR_STAFF_EMAIL")
    process.exit(1)
  }

  const env = loadEnv()
  const supabase = createServiceSupabase(env)
  const { staffId, clientId } = await ensureSandboxClientAndStaff(supabase, staffEmail)
  const fixtures = await ensureFixtures(supabase, { clientId, staffId })

  const runs = [
    await queueRun(supabase, {
      clientId,
      taxReturnId: fixtures.taxReturnId,
      staffId,
      kind: "bookkeeping",
      input: {
        agentKind: "bookkeeping",
        bookkeeping_mode: "quickbooks_partner",
        primary_state: "NC",
        filing_states: ["NC"],
        multi_state_filer: false,
        moved_this_year: false,
        taskGoal: "Classify transactions and produce bookkeeping handoff artifacts.",
        priority: "normal",
        constraints: "Flag low-confidence items for reviewer confirmation.",
        notes: "Smoke test run",
        taxYear: fixtures.taxYear,
        serviceType: "bookkeeping",
        import_batch_id: fixtures.importBatchId,
      },
    }),
    await queueRun(supabase, {
      clientId,
      taxReturnId: fixtures.taxReturnId,
      staffId,
      kind: "tax",
      input: {
        agentKind: "tax",
        bookkeeping_mode: "full_agent",
        primary_state: "NC",
        filing_states: ["NC"],
        multi_state_filer: false,
        moved_this_year: false,
        taskGoal: "Build draft tax prep packet and highlight missing items.",
        priority: "normal",
        constraints: "Draft-only. Human review required.",
        notes: "Smoke test run",
        taxYear: fixtures.taxYear,
        serviceType: "individual_tax",
        import_batch_id: fixtures.importBatchId,
      },
    }),
    await queueRun(supabase, {
      clientId,
      taxReturnId: fixtures.taxReturnId,
      staffId,
      kind: "advisory",
      input: {
        agentKind: "advisory",
        bookkeeping_mode: "full_agent",
        primary_state: "NC",
        filing_states: ["NC"],
        multi_state_filer: false,
        moved_this_year: false,
        taskGoal: "Prepare advisory strategy draft with risk and savings opportunities.",
        priority: "normal",
        constraints: "No final advice. Human review required.",
        notes: "Smoke test run",
        taxYear: fixtures.taxYear,
        serviceType: "advisory",
        import_batch_id: fixtures.importBatchId,
      },
    }),
  ]

  const results = []
  for (const run of runs) {
    results.push(await processAndReport(supabase, env, run))
  }

  console.log("")
  console.log("Smoke test complete")
  console.log("Client id:", clientId)
  console.log("Import batch id:", fixtures.importBatchId)
  for (const r of results) {
    console.log(
      `${r.kind.toUpperCase()} | run=${r.id} | status=${r.status} | exports=${r.exports}${
        r.error ? ` | error=${r.error}` : ""
      }`
    )
  }

  const failed = results.filter((r) => r.status !== "completed")
  if (failed.length > 0) {
    process.exitCode = 2
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
