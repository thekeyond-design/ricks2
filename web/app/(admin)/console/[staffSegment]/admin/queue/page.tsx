import Link from "next/link"
import { createAdminClient } from "@/lib/supabase/admin"
import { staffAdminPage } from "@/lib/staff-console-path"
import type { ReturnStatus } from "@/types/database"
import { AdminPageHeader, AdminStatCard } from "@/components/admin/admin-page-shell"
import { AlertCircle, Clock3, FileCheck, ArrowUpRight } from "lucide-react"
import { ActorAvatar } from "@/components/admin/table-ui"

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
  const supabase = createAdminClient()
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
    <article className="rounded-xl border border-[#F3F4F6] bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
      <h2 className="text-sm font-semibold text-[#111827]">{title}</h2>
      <p className="mt-1 text-xs tabular-nums text-[#6B7280]">
        {rows.length} item{rows.length === 1 ? "" : "s"}
      </p>
      <div className="mt-3">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-[#E6EAF0] bg-slate-50/70 px-4 py-5">
            <p className="text-xs text-[#6B7280]">No items in this queue.</p>
            <button
              type="button"
              disabled
              className="mt-3 inline-flex h-8 items-center justify-center rounded-md border border-[#D9DEE8] bg-white px-2.5 text-[11px] font-medium text-slate-400 opacity-80"
            >
              + Manually add task
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#F3F4F6] bg-white">
            {rows.map((row) => (
              <Link
                key={row.id}
                href={staffAdminPage(`/clients/${row.client_id}`)}
                className="group flex items-start gap-3 border-b border-[#F3F4F6] px-4 py-5 transition-[background-color] duration-200 ease-in-out last:border-b-0 hover:bg-[#F9FAFB]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium tabular-nums text-[#111827]">
                    {row.tax_year} · {row.service_type.replace("_", " ")}
                  </p>
                  <p className="mt-1 text-xs text-[#6B7280] tabular-nums">
                    {LABELS[row.status]} · Updated{" "}
                    {new Date(row.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                  <div className="mt-3">
                    <ActorAvatar variant="human" label="Staff" />
                  </div>
                </div>
                <div className="shrink-0 pt-0.5 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 group-focus-within:opacity-100">
                  <span className="inline-flex rounded-md p-2 text-slate-500 group-hover:bg-slate-100 group-hover:text-slate-900">
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                    <span className="sr-only">Open client folder</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}
