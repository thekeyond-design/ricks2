import Link from "next/link"
import { Mail, ArrowUpRight } from "lucide-react"
import { PortalInviteForm } from "@/components/admin/portal-invite-form"

export function DashboardQuickInviteCard({ invitesPageHref }: { invitesPageHref: string }) {
  return (
    <section className="rounded-xl border border-[#C4A574]/35 bg-gradient-to-br from-[#fdf7ec] to-white p-4 shadow-[0_4px_20px_rgba(27,61,114,0.06)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B3D72] text-white">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Send portal invite</h2>
            <p className="mt-0.5 max-w-md text-xs text-slate-600">
              Create a one-time link for an existing client. Copy or share it from your phone — no Supabase needed.
            </p>
          </div>
        </div>
        <Link
          href={invitesPageHref}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3D72] hover:underline"
        >
          All invites
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="mt-4">
        <PortalInviteForm compact invitesPageHref={invitesPageHref} />
      </div>
    </section>
  )
}
