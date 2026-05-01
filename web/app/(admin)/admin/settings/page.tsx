import { AdminPageHeader } from "@/components/admin/admin-page-shell"
import { ShieldCheck, LockKeyhole, AlertTriangle, ServerCog } from "lucide-react"

export const metadata = { title: "Settings | Staff Dashboard" }

const checklist = [
  "Apply migration 008 (scheduled_emails, precall_submissions, onboarding quote recovery + portal signup timestamps) in Supabase",
  "Apply pending SQL migrations (Realtime, audit insert, intake_snapshots + claim function) in Supabase",
  "Confirm SUPABASE_SERVICE_ROLE_KEY on server for intake API and admin jobs (never expose to browser)",
  "Set CRON_SECRET on Vercel (cron calls /api/cron/email-automation with Authorization: Bearer …). Hobby plan: one run per day (see vercel.json schedule).",
  "Set CALCOM_WEBHOOK_SECRET and point Cal.com webhooks to /api/webhooks/calcom (Bearer same secret)",
  "Confirm RESEND_API_KEY and RESEND_FROM_EMAIL for nurture, booking, abandonment, and post-filing email",
  "Optional: NEXT_PUBLIC_GOOGLE_REVIEW_URL for completion emails; GA / Meta IDs only load after marketing consent",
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
  const hasResendFrom = !!process.env.RESEND_FROM_EMAIL?.trim()
  const hasCronSecret = !!process.env.CRON_SECRET?.trim()
  const hasCalWebhook = !!process.env.CALCOM_WEBHOOK_SECRET?.trim()
  const hasGa = !!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()
  const hasMetaPixel = !!process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()
  const hasReviewLink = !!process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim()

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
                Resend API: <span className="font-semibold text-foreground">{hasResend ? "set" : "optional"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                Resend from address:{" "}
                <span className="font-semibold text-foreground">{hasResendFrom ? "set" : "optional"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                CRON_SECRET (daily email queue on Hobby — see vercel.json):{" "}
                <span className="font-semibold text-foreground">{hasCronSecret ? "set" : "optional"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                Cal.com webhook secret:{" "}
                <span className="font-semibold text-foreground">{hasCalWebhook ? "set" : "optional"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                GA4 measurement ID (consent-gated):{" "}
                <span className="font-semibold text-foreground">{hasGa ? "set" : "optional"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                Meta Pixel ID (consent-gated):{" "}
                <span className="font-semibold text-foreground">{hasMetaPixel ? "set" : "optional"}</span>
              </li>
              <li className="rounded-lg border border-border px-3 py-2">
                Public review URL (post-complete emails):{" "}
                <span className="font-semibold text-foreground">{hasReviewLink ? "set" : "optional"}</span>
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
