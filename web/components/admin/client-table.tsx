"use client"

import Link from "next/link"
import { useTransition } from "react"
import { updateReturnStatus } from "@/app/(admin)/console/[staffSegment]/admin/dashboard/actions"
import type { ReturnStatus } from "@/types/database"
import { AlertCircle, FileText, MessageSquare, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export interface ClientRow {
  clientId:    string
  name:        string
  entityType:  string | null
  serviceType: string | null
  taxYear:     number | null
  returnId:    string | null
  status:      ReturnStatus | null
  docCount:    number
  msgCount:    number
  lastActivity: string | null
  flag:        "no_docs" | "missing_items" | "ready_to_sign" | null
}

const STATUS_OPTIONS: { value: ReturnStatus; label: string }[] = [
  { value: "received",      label: "Received" },
  { value: "missing_items", label: "Missing Items" },
  { value: "in_review",     label: "In Review" },
  { value: "ready_to_sign", label: "Ready to Sign" },
  { value: "filed",         label: "Filed" },
  { value: "complete",      label: "Complete" },
]

const STATUS_COLORS: Record<ReturnStatus, string> = {
  received:      "bg-blue-50 text-blue-700",
  missing_items: "bg-amber-50 text-amber-700",
  in_review:     "bg-purple-50 text-purple-700",
  ready_to_sign: "bg-emerald-50 text-emerald-700",
  filed:         "bg-navy/10 text-navy",
  complete:      "bg-muted text-muted-foreground",
}

const SERVICE_LABELS: Record<string, string> = {
  individual_tax: "Individual",
  business_tax:   "Business",
  bookkeeping:    "Bookkeeping",
  payroll:        "Payroll",
  advisory:       "Advisory",
  prior_year:     "Prior Year",
  irs_notice:     "IRS Notice",
}

function StatusSelect({ returnId, current }: { returnId: string; current: ReturnStatus }) {
  const [isPending, startTransition] = useTransition()

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as ReturnStatus
    startTransition(async () => { await updateReturnStatus(returnId, next) })
  }

  return (
    <select
      value={current}
      onChange={handleChange}
      disabled={isPending}
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-semibold border-0 cursor-pointer transition-opacity",
        STATUS_COLORS[current],
        isPending && "opacity-50"
      )}
    >
      {STATUS_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}

export function ClientTable({ rows, adminBasePath }: { rows: ClientRow[]; adminBasePath: string }) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border bg-white p-12 text-center text-sm text-muted-foreground">
        No clients yet. They'll appear here after signing up.
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/40">
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">Client</th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">Service</th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">Year</th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">Docs</th>
            <th className="text-left px-4 py-3 font-medium text-muted-foreground">Flags</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.clientId} className="hover:bg-muted/20 transition-colors">
              <td className="px-4 py-3">
                <p className="font-medium text-foreground">{row.name || "—"}</p>
                <p className="text-xs text-muted-foreground capitalize">{row.entityType ?? "Individual"}</p>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {row.serviceType ? SERVICE_LABELS[row.serviceType] ?? row.serviceType : "—"}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {row.taxYear ?? "—"}
              </td>
              <td className="px-4 py-3">
                {row.returnId && row.status ? (
                  <StatusSelect returnId={row.returnId} current={row.status} />
                ) : (
                  <span className="text-xs text-muted-foreground">No return</span>
                )}
              </td>
              <td className="px-4 py-3">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <FileText className="w-3.5 h-3.5" />
                  {row.docCount}
                  {row.msgCount > 0 && (
                    <span className="ml-1 flex items-center gap-0.5 text-gold font-semibold">
                      <MessageSquare className="w-3.5 h-3.5" />
                      {row.msgCount}
                    </span>
                  )}
                </span>
              </td>
              <td className="px-4 py-3">
                {row.flag === "no_docs" && (
                  <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">
                    <AlertCircle className="w-3 h-3" /> No docs
                  </span>
                )}
                {row.flag === "missing_items" && (
                  <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">
                    <AlertCircle className="w-3 h-3" /> Missing items
                  </span>
                )}
                {row.flag === "ready_to_sign" && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5">
                    ✓ Ready to sign
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`${adminBasePath}/clients/${row.clientId}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:underline"
                >
                  Open <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
