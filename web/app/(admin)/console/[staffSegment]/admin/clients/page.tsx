import { createAdminClient } from "@/lib/supabase/admin"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"
import { ClientTable, type ClientRow } from "@/components/admin/client-table"
import type { ReturnStatus } from "@/types/database"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { Users, MessageSquare, FileText } from "lucide-react"

export const metadata = { title: "Clients | Staff Dashboard" }

export default async function AdminClientsPage() {
  const supabase = createAdminClient()
  const adminBasePath = getStaffAdminBasePath()

  const [clientsRes, returnsRes, docsRes, msgsRes] = await Promise.all([
    supabase.from("clients").select("id, profile_id, entity_name, entity_type, created_at"),
    supabase.from("tax_returns").select("id, client_id, tax_year, service_type, status, updated_at"),
    supabase.from("documents").select("id, client_id"),
    supabase.from("messages").select("id, client_id, read_at, sender_role").eq("sender_role", "client").is("read_at", null),
  ])

  const clients = (clientsRes.data ?? []) as {
    id: string
    profile_id: string
    entity_name: string | null
    entity_type: string | null
    created_at: string
  }[]
  const uniqueClients = Object.values(
    clients.reduce<Record<string, (typeof clients)[number]>>((acc, client) => {
      const existing = acc[client.profile_id]
      if (!existing || new Date(client.created_at).getTime() < new Date(existing.created_at).getTime()) {
        acc[client.profile_id] = client
      }
      return acc
    }, {})
  )
  const returns = (returnsRes.data ?? []) as {
    id: string
    client_id: string
    tax_year: number
    service_type: string
    status: ReturnStatus
    updated_at: string
  }[]
  const documents = (docsRes.data ?? []) as { id: string; client_id: string }[]
  const messages = (msgsRes.data ?? []) as { id: string; client_id: string }[]

  const profileIds = uniqueClients.map((c) => c.profile_id)
  const { data: profilesData } = profileIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", profileIds)
    : { data: [] }
  const profiles = (profilesData ?? []) as { id: string; full_name: string | null }[]

  const profileMap = Object.fromEntries(profiles.map((p) => [p.id, p]))
  const docCounts = documents.reduce<Record<string, number>>((acc, d) => {
    acc[d.client_id] = (acc[d.client_id] ?? 0) + 1
    return acc
  }, {})
  const msgCounts = messages.reduce<Record<string, number>>((acc, m) => {
    acc[m.client_id] = (acc[m.client_id] ?? 0) + 1
    return acc
  }, {})
  const returnMap = Object.fromEntries(returns.map((r) => [r.client_id, r]))

  const rows: ClientRow[] = uniqueClients.map((client) => {
    const profile = profileMap[client.profile_id]
    const ret = returnMap[client.id] ?? null
    const docCount = docCounts[client.id] ?? 0
    const msgCount = msgCounts[client.id] ?? 0

    let flag: ClientRow["flag"] = null
    if (ret?.status === "missing_items") flag = "missing_items"
    else if (ret?.status === "ready_to_sign") flag = "ready_to_sign"
    else if (ret && docCount === 0) flag = "no_docs"

    return {
      clientId: client.id,
      name: profile?.full_name ?? "Unknown",
      entityType: client.entity_type,
      serviceType: ret?.service_type ?? null,
      taxYear: ret?.tax_year ?? null,
      returnId: ret?.id ?? null,
      status: ret?.status ?? null,
      docCount,
      msgCount,
      lastActivity: ret?.updated_at ?? null,
      flag,
    }
  })

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="All Clients"
        description="Browse client folders, monitor status, and respond faster."
        badge="Client Operations"
      />
      <section className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard icon={Users} label="Total clients" value={uniqueClients.length} />
        <AdminStatCard icon={FileText} label="Uploaded docs" value={documents.length} />
        <AdminStatCard icon={MessageSquare} label="Unread client messages" value={messages.length} />
      </section>
      <ClientTable rows={rows} adminBasePath={adminBasePath} />
    </div>
  )
}

