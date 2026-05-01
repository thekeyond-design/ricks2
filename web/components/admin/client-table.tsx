"use client"

import Link from "next/link"
import type { ChangeEvent, ReactNode } from "react"
import { useTransition } from "react"
import { updateReturnStatus } from "@/app/(admin)/console/[staffSegment]/admin/dashboard/actions"
import type { ReturnStatus } from "@/types/database"
import { AlertCircle, FileText, MessageSquare, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { EmptyWorkspaceState } from "@/components/admin/empty-workspace-state"
import { Tabular } from "@/components/admin/table-ui"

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

const STATUS_STYLE: Record<
  ReturnStatus,
  { dot: string; soft: string; text: string }
> = {
  received:      { dot: "bg-slate-400",      soft: "bg-slate-500/10",      text: "text-slate-800" },
  missing_items: { dot: "bg-amber-600",      soft: "bg-amber-500/12",      text: "text-amber-950/90" },
  in_review:     { dot: "bg-indigo-500",     soft: "bg-indigo-500/10",    text: "text-indigo-950/90" },
  ready_to_sign: { dot: "bg-emerald-600",   soft: "bg-emerald-600/10",   text: "text-emerald-950/90" },
  filed:         { dot: "bg-sky-600",        soft: "bg-sky-600/10",       text: "text-sky-950/90" },
  complete:      { dot: "bg-slate-400",      soft: "bg-slate-500/8",      text: "text-slate-700" },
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
  const s = STATUS_STYLE[current]

  function handleChange(e: ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as ReturnStatus
    startTransition(async () => { await updateReturnStatus(returnId, next) })
  }

  return (
    <div
      className={cn(
        "inline-flex max-w-full items-center gap-2 rounded-md px-2 py-1.5 transition-opacity",
        s.soft,
        isPending && "opacity-50"
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", s.dot)} aria-hidden />
      <select
        value={current}
        onChange={handleChange}
        disabled={isPending}
        aria-label="Return status"
        className={cn(
          "cursor-pointer border-0 bg-transparent pr-6 text-xs font-medium leading-none focus:ring-0 focus:outline-none disabled:cursor-not-allowed",
          s.text,
          "appearance-none bg-[length:0.65rem] bg-[right_0.15rem_center] bg-no-repeat",
          "[background-image:url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2364748b%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')]"
        )}
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}

function FlagBadge({
  dotClass,
  softClass,
  textClass,
  children,
}: {
  dotClass: string
  softClass: string
  textClass: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium",
        softClass,
        textClass
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)} aria-hidden />
      {children}
    </span>
  )
}

export function ClientTable({ rows, adminBasePath }: { rows: ClientRow[]; adminBasePath: string }) {
  if (!rows.length) {
    return (
      <EmptyWorkspaceState
        icon={FileText}
        title="No client folders yet"
        subtitle="Client records will appear here once onboarding and account linking are complete."
      />
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#F3F4F6] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[#F3F4F6] bg-slate-50/80">
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Client</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Service</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Year</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Docs</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-slate-500">Flags</th>
            <th className="px-6 py-3 w-14" aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.clientId}
              className="group border-b border-[#F3F4F6] transition-[background-color] duration-200 ease-in-out last:border-b-0 hover:bg-[#F9FAFB]"
            >
              <td className="px-6 py-5 align-top">
                <p className="font-medium text-[#111827]">{row.name || "—"}</p>
                <p className="mt-0.5 text-xs font-normal capitalize text-[#6B7280]">{row.entityType ?? "Individual"}</p>
              </td>
              <td className="px-6 py-5 align-top text-[#6B7280]">
                {row.serviceType ? SERVICE_LABELS[row.serviceType] ?? row.serviceType : "—"}
              </td>
              <td className="px-6 py-5 align-top text-[#6B7280]">
                <Tabular>{row.taxYear ?? "—"}</Tabular>
              </td>
              <td className="px-6 py-5 align-top">
                {row.returnId && row.status ? (
                  <StatusSelect returnId={row.returnId} current={row.status} />
                ) : (
                  <span className="text-xs text-[#6B7280]">No return</span>
                )}
              </td>
              <td className="px-6 py-5 align-top text-[#6B7280]">
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                  <Tabular>{row.docCount}</Tabular>
                  {row.msgCount > 0 && (
                    <span className="ml-1 inline-flex items-center gap-0.5 text-xs font-medium text-amber-900/85">
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      <Tabular>{row.msgCount}</Tabular>
                    </span>
                  )}
                </span>
              </td>
              <td className="px-6 py-5 align-top">
                {row.flag === "no_docs" && (
                  <FlagBadge dotClass="bg-amber-600" softClass="bg-amber-500/12" textClass="text-amber-950/90">
                    <AlertCircle className="h-3 w-3 opacity-80" aria-hidden />
                    No docs
                  </FlagBadge>
                )}
                {row.flag === "missing_items" && (
                  <FlagBadge dotClass="bg-amber-600" softClass="bg-amber-500/12" textClass="text-amber-950/90">
                    <AlertCircle className="h-3 w-3 opacity-80" aria-hidden />
                    Missing items
                  </FlagBadge>
                )}
                {row.flag === "ready_to_sign" && (
                  <FlagBadge dotClass="bg-emerald-600" softClass="bg-emerald-600/10" textClass="text-emerald-950/90">
                    Ready to sign
                  </FlagBadge>
                )}
              </td>
              <td className="px-6 py-5 align-top text-right">
                <div className="flex justify-end gap-0.5 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 focus-within:opacity-100">
                  <Link
                    href={`${adminBasePath}/clients/${row.clientId}`}
                    title="Open client folder"
                    className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                    <span className="sr-only">Open client folder</span>
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
