import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { staffAdminPage } from "@/lib/staff-console-path"
import type { ReturnStatus } from "@/types/database"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { AlertCircle, Clock3, FileCheck } from "lucide-react"

export const metadata = { title: "Queue | Staff Dashboard" }

const LABELS: Record<ReturnStatus, string> = {
  received: "Received",
  missing_items: "Missing Items",
  in_review: "In Review",
  ready_to_sign: "Ready to Sign",
  filed: "Filed",
  complete: "Complete",
}

export default async function AdminQueuePage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from("tax_returns")
    .select("id, client_id, tax_year, service_type, status, updated_at")
    .order("updated_at", { ascending: false })
    .limit(40)

  const returns = (data ?? []) as {
    id: string
    client_id: string
    tax_year: number
    service_type: string
    status: ReturnStatus
    updated_at: string
  }[]

  const grouped = {
    missing_items: returns.filter((r) => r.status === "missing_items"),
    in_review: returns.filter((r) => r.status === "in_review"),
    ready_to_sign: returns.filter((r) => r.status === "ready_to_sign"),
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Work Queue"
        description="Prioritized view for what needs staff action first."
        badge="Action Center"
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard icon={AlertCircle} label="Needs follow-up" value={grouped.missing_items.length} />
        <AdminStatCard icon={Clock3} label="In review" value={grouped.in_review.length} />
        <AdminStatCard icon={FileCheck} label="Ready to sign" value={grouped.ready_to_sign.length} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <QueueColumn title="Needs Client Follow-up" rows={grouped.missing_items} />
        <QueueColumn title="In Review" rows={grouped.in_review} />
        <QueueColumn title="Ready to Sign" rows={grouped.ready_to_sign} />
      </section>
    </div>
  )
}

function QueueColumn({
  title,
  rows,
}: {
  title: string
  rows: { id: string; client_id: string; tax_year: number; service_type: string; status: ReturnStatus; updated_at: string }[]
}) {
  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{rows.length} item{rows.length === 1 ? "" : "s"}</p>
      <div className="mt-3 space-y-2">
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-4 text-xs text-muted-foreground">No items in this queue.</p>
        ) : (
          rows.map((row) => (
            <Link key={row.id} href={staffAdminPage(`/clients/${row.client_id}`)} className="block rounded-lg border px-3 py-3 hover:border-gold transition-colors">
              <p className="text-xs font-semibold text-foreground">
                {row.tax_year} · {row.service_type.replace("_", " ")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {LABELS[row.status]} · Updated{" "}
                {new Date(row.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </p>
            </Link>
          ))
        )}
      </div>
    </article>
  )
}

