import { createClient } from "@/lib/supabase/server"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"
import { ClientTable, type ClientRow } from "@/components/admin/client-table"
import { Users, Clock, FileCheck, AlertCircle } from "lucide-react"
import type { ReturnStatus } from "@/types/database"

export const metadata = { title: "Staff Dashboard | Rick Accounting" }

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  const adminBasePath = getStaffAdminBasePath()

  const [clientsRes, returnsRes, docsRes, msgsRes] = await Promise.all([
    supabase.from("clients").select("id, profile_id, entity_name, entity_type"),
    supabase.from("tax_returns").select("id, client_id, tax_year, service_type, status, updated_at"),
    supabase.from("documents").select("id, client_id"),
    supabase.from("messages").select("id, client_id, read_at, sender_role").eq("sender_role", "client").is("read_at", null),
  ])

  const clients   = (clientsRes.data  ?? []) as { id: string; profile_id: string; entity_name: string | null; entity_type: string | null }[]
  const returns   = (returnsRes.data  ?? []) as { id: string; client_id: string; tax_year: number; service_type: string; status: ReturnStatus; updated_at: string }[]
  const documents = (docsRes.data     ?? []) as { id: string; client_id: string }[]
  const messages  = (msgsRes.data     ?? []) as { id: string; client_id: string }[]

  // fetch profiles for all client profile_ids
  const profileIds = clients.map((c) => c.profile_id)
  const { data: profilesData } = profileIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", profileIds)
    : { data: [] }
  const profiles = (profilesData ?? []) as { id: string; full_name: string | null }[]

  const profileMap  = Object.fromEntries(profiles.map((p) => [p.id, p]))
  const docCounts   = documents.reduce<Record<string, number>>((acc, d) => { acc[d.client_id] = (acc[d.client_id] ?? 0) + 1; return acc }, {})
  const msgCounts   = messages.reduce<Record<string, number>>((acc, m) => { acc[m.client_id] = (acc[m.client_id] ?? 0) + 1; return acc }, {})
  const returnMap   = Object.fromEntries(returns.map((r) => [r.client_id, r]))

  const rows: ClientRow[] = clients.map((client) => {
    const profile  = profileMap[client.profile_id]
    const ret      = returnMap[client.id] ?? null
    const docCount = docCounts[client.id] ?? 0
    const msgCount = msgCounts[client.id] ?? 0

    let flag: ClientRow["flag"] = null
    if (ret?.status === "missing_items")   flag = "missing_items"
    else if (ret?.status === "ready_to_sign") flag = "ready_to_sign"
    else if (ret && docCount === 0)        flag = "no_docs"

    return {
      clientId:    client.id,
      name:        profile?.full_name ?? "Unknown",
      entityType:  client.entity_type,
      serviceType: ret?.service_type ?? null,
      taxYear:     ret?.tax_year ?? null,
      returnId:    ret?.id ?? null,
      status:      ret?.status ?? null,
      docCount,
      msgCount,
      lastActivity: ret?.updated_at ?? null,
      flag,
    }
  })

  // summary stats
  const inReview    = returns.filter((r) => r.status === "in_review").length
  const needsAttn   = rows.filter((r) => r.flag === "no_docs" || r.flag === "missing_items").length
  const readyToSign = returns.filter((r) => r.status === "ready_to_sign").length

  const stats = [
    { label: "Total Clients",   value: clients.length,  icon: Users,      color: "text-navy" },
    { label: "In Review",       value: inReview,        icon: Clock,      color: "text-purple-600" },
    { label: "Ready to Sign",   value: readyToSign,     icon: FileCheck,  color: "text-emerald-600" },
    { label: "Needs Attention", value: needsAttn,       icon: AlertCircle,color: "text-amber-600" },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Client Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">All active clients and return status at a glance.</p>
      </div>

      {/* summary bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <Icon className={`w-4 h-4 ${color}`} />
              <p className="text-xs font-medium text-muted-foreground">{label}</p>
            </div>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* client table */}
      <ClientTable rows={rows} adminBasePath={adminBasePath} />
    </div>
  )
}
