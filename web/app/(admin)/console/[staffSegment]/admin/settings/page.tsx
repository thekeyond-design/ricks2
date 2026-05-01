import { AdminPageHeader } from "@/components/admin/admin-page-shell"
import { SlidersHorizontal } from "lucide-react"
import { SettingsControlStrip } from "@/components/admin/settings-control-strip"
import { DeploySweepVault, type VaultEnvRowDef } from "@/components/admin/deploy-sweep-vault"
import { SecurityChecklistPanel } from "@/components/admin/security-checklist-panel"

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

function buildVaultRows(): VaultEnvRowDef[] {
  return [
    {
      envKey: "NEXT_PUBLIC_SUPABASE_URL",
      label: "Public Supabase URL",
      hasValue: !!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
      inlinePlaintext: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      secret: false,
    },
    {
      envKey: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      label: "Supabase anon key (public client key)",
      hasValue: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
      secret: true,
    },
    {
      envKey: "SUPABASE_SERVICE_ROLE_KEY",
      label: "Supabase service role (server only)",
      hasValue: !!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
      secret: true,
    },
    {
      envKey: "RESEND_API_KEY",
      label: "Resend API key",
      hasValue: !!process.env.RESEND_API_KEY?.trim(),
      secret: true,
    },
    {
      envKey: "RESEND_FROM_EMAIL",
      label: "Resend from address",
      hasValue: !!process.env.RESEND_FROM_EMAIL?.trim(),
      inlinePlaintext: process.env.RESEND_FROM_EMAIL ?? "",
      secret: false,
    },
    {
      envKey: "CRON_SECRET",
      label: "CRON_SECRET (email automation bearer)",
      hasValue: !!process.env.CRON_SECRET?.trim(),
      secret: true,
    },
    {
      envKey: "CALCOM_WEBHOOK_SECRET",
      label: "Cal.com webhook secret",
      hasValue: !!process.env.CALCOM_WEBHOOK_SECRET?.trim(),
      secret: true,
    },
    {
      envKey: "NEXT_PUBLIC_GA_MEASUREMENT_ID",
      label: "GA4 measurement ID (consent-gated)",
      hasValue: !!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim(),
      inlinePlaintext: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "",
      secret: false,
    },
    {
      envKey: "NEXT_PUBLIC_META_PIXEL_ID",
      label: "Meta Pixel ID (consent-gated)",
      hasValue: !!process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim(),
      inlinePlaintext: process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "",
      secret: false,
    },
    {
      envKey: "NEXT_PUBLIC_GOOGLE_REVIEW_URL",
      label: "Public review URL (post-complete emails)",
      hasValue: !!process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim(),
      inlinePlaintext: process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ?? "",
      secret: false,
    },
  ]
}

export default async function AdminSettingsPage() {
  const vaultRows = buildVaultRows()

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Operations Settings"
        description="Security and workflow controls for internal staff processes."
        badge="Internal Controls"
        icon={SlidersHorizontal}
      />

      <SettingsControlStrip />

      <section className="space-y-3">
        <DeploySweepVault rows={vaultRows} />
      </section>

      <SecurityChecklistPanel items={checklist} />
    </div>
  )
}
