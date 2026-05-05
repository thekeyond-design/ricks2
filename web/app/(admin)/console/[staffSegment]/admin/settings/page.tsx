import { AdminPageHeader } from "@/components/admin/admin-page-shell"
import {
  SlidersHorizontal,
  BellRing,
  ShieldCheck,
  Users2,
  Globe,
  Clock3,
  Save,
  Mail,
} from "lucide-react"

export const metadata = { title: "Settings | Staff Dashboard" }

export default async function AdminSettingsPage() {
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Office Settings"
        description="Day-to-day preferences for staff operations, client communication, and portal behavior."
        badge="Workspace"
        icon={SlidersHorizontal}
      />

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <BellRing className="h-3.5 w-3.5 text-[#1B3D72]" />
            Notifications
          </p>
          <div className="mt-4 space-y-3 text-sm">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <span>Email alerts for new client messages</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <span>Daily queue digest (8:00 AM)</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <span>Notify when returns move to ready-to-sign</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
          </div>
        </article>

        <article className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1B3D72]" />
            Security
          </p>
          <div className="mt-4 space-y-3 text-sm">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <span>Require 2FA for staff sign-in</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <span>Auto sign-out after 30 minutes idle</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <span>Mask sensitive IDs in staff previews</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
          </div>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <article className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Users2 className="h-3.5 w-3.5 text-[#1B3D72]" />
            Client Experience
          </p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <label className="flex items-center justify-between gap-3">
              <span>Friendly onboarding copy</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
            <label className="flex items-center justify-between gap-3">
              <span>Show return-copy request shortcut</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-[#1B3D72]" />
            </label>
          </div>
        </article>
        <article className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Globe className="h-3.5 w-3.5 text-[#1B3D72]" />
            Office Profile
          </p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p>Business hours: Mon–Fri, 9:00 AM–5:00 PM</p>
            <p>Primary contact: frontdesk@ricksaccounting.com</p>
            <p>Timezone: Eastern Time (US)</p>
          </div>
        </article>
        <article className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Clock3 className="h-3.5 w-3.5 text-[#1B3D72]" />
            Reminder Defaults
          </p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p>Missing-item reminder: every 5 days</p>
            <p>Ready-to-sign follow-up: every 3 days</p>
            <p>Consultation no-show follow-up: next business day</p>
          </div>
        </article>
      </section>

      <section className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <h2 className="text-sm font-semibold text-slate-900">Communication defaults</h2>
        <p className="mt-1 text-xs text-slate-500">
          Set the default language tone for client emails and portal updates.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <Mail className="h-3.5 w-3.5 text-[#1B3D72]" />
              New client welcome subject
            </span>
            <input
              defaultValue="Welcome to Rick Accounting — your secure portal is ready"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-slate-700">Missing-items reminder tone</span>
            <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/40">
              <option>Friendly and reassuring</option>
              <option>Direct and concise</option>
              <option>Formal</option>
            </select>
          </label>
        </div>
        <button
          type="button"
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white hover:bg-[#122B54]"
        >
          <Save className="h-4 w-4" />
          Save settings
        </button>
      </section>
    </div>
  )
}
