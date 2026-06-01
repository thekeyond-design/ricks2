import Link from "next/link"
import { Inbox, ArrowUpRight } from "lucide-react"

export function DashboardAccessRequestsCard({
  invitesPageHref,
  pendingCount,
  approvedCount,
}: {
  invitesPageHref: string
  pendingCount: number
  approvedCount: number
}) {
  const needsAction = pendingCount + approvedCount

  return (
    <section className="rounded-xl border border-[#C4A574]/35 bg-gradient-to-br from-[#fdf7ec] to-white p-4 shadow-[0_4px_20px_rgba(27,61,114,0.06)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B3D72] text-white">
            <Inbox className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Portal access requests</h2>
            <p className="mt-0.5 max-w-md text-xs text-slate-600">
              Existing clients submit their email for review. Approve, then send the one-time signup link from Invites.
            </p>
          </div>
        </div>
        <Link
          href={invitesPageHref}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3D72] hover:underline"
        >
          Review queue
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <div className="rounded-lg border border-amber-200/80 bg-amber-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800">Pending review</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-950">{pendingCount}</p>
        </div>
        <div className="rounded-lg border border-sky-200/80 bg-sky-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-800">Approved — send invite</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-sky-950">{approvedCount}</p>
        </div>
        {needsAction === 0 ? (
          <p className="self-center text-xs text-slate-500">No requests waiting on you right now.</p>
        ) : (
          <Link
            href={invitesPageHref}
            className="inline-flex h-10 items-center self-end rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54]"
          >
            Open access queue
          </Link>
        )}
      </div>
    </section>
  )
}
