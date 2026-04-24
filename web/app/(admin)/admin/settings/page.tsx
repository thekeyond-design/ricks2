import { AdminPageHeader } from "@/components/admin/admin-page-shell"
import { ShieldCheck, LockKeyhole, AlertTriangle, ServerCog } from "lucide-react"

export const metadata = { title: "Settings | Staff Dashboard" }

const checklist = [
  "Apply pending SQL migrations (Realtime, audit insert, intake_snapshots + claim function) in Supabase",
  "Confirm SUPABASE_SERVICE_ROLE_KEY on server for intake API and admin jobs (never expose to browser)",
  "Confirm staff/admin MFA is enabled",
  "Review user roles and least-privilege access",
  "Validate secure upload notices on client-facing pages",
  "Check retention/deletion policy and SOP links",
  "Confirm incident-response contacts are current",
  "Smoke-test discovery plan → persist → signup → portal claim → staff client folder",
]

export default async function AdminSettingsPage() {
  const hasServiceRole = !!process.env.SUPABASE_SERVICE_ROLE_KEY
  const hasPublicSupabase = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const hasResend = !!process.env.RESEND_API_KEY

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Operations Settings"
        description="Security and workflow controls for internal staff processes."
        badge="Internal Controls"
      />
      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border bg-white p-4 shadow-sm">
          <ShieldCheck className="h-5 w-5 text-gold" />
          <p className="mt-2 text-sm font-semibold text-foreground">Security baseline</p>
          <p className="mt-1 text-xs text-muted-foreground">Review core protections before each busy season.</p>
        </article>
        <article className="rounded-2xl border bg-white p-4 shadow-sm">
          <LockKeyhole className="h-5 w-5 text-gold" />
          <p className="mt-2 text-sm font-semibold text-foreground">Access control</p>
          <p className="mt-1 text-xs text-muted-foreground">Keep role permissions aligned with least privilege.</p>
        </article>
        <article className="rounded-2xl border bg-white p-4 shadow-sm">
          <AlertTriangle className="h-5 w-5 text-gold" />
          <p className="mt-2 text-sm font-semibold text-foreground">Incident readiness</p>
          <p className="mt-1 text-xs text-muted-foreground">Keep response contacts and SOP paths current.</p>
        </article>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <ServerCog className="h-5 w-5 text-navy shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-foreground">Deploy sweep (read-only)</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Presence flags only — values are never shown. Use Vercel / Supabase dashboards to fix gaps.
            </p>
            <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <li className="rounded-lg border border-border px-3 py-2">
                Public Supabase URL + anon key:{" "}
                <span className="font-semibold text-foreground">{hasPublicSupabase ? "set" : "missing"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                Service role (intake API + audits):{" "}
                <span className="font-semibold text-foreground">{hasServiceRole ? "set" : "missing"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                Resend: <span className="font-semibold text-foreground">{hasResend ? "set" : "optional"}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-foreground">Security & launch checklist</h2>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          {checklist.map((item) => (
            <li key={item} className="rounded-lg border border-border px-3 py-2">
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
