# Operations and deployment

## Repository layout

- **`web/`** — Next.js App Router app (Vercel project root is often `web/`).
- **`web/supabase/migrations/`** — SQL to apply in Supabase in order (see below).
- **`web/vercel.json`** — Cron definition (path + schedule).

## Supabase migrations (apply in order)

Run each file once in the Supabase SQL editor (or your migration pipeline) for the linked project:

| Order | File | Purpose |
|------:|------|---------|
| 1 | `003_realtime_publication.sql` | Realtime publication. |
| 2 | `004_audit_log_staff_insert.sql` | Audit log staff insert policy. |
| 3 | `005_intake_snapshots.sql` | Intake snapshots + `claim_intake_snapshot` RPC. |
| 4 | `006_onboarding_quotes.sql` | Quote + Stripe gate before signup. |
| 5 | `007_lead_magnet_captures.sql` | Lead magnet table + staff read policy. |
| 6 | `008_email_automation.sql` | `scheduled_emails`, `precall_submissions`, quote `recovery_email` / `portal_signup_at`. |
| … | `010_existing_customer_invites.sql` | Hashed one-time portal invite tokens (`/signup?ec=…`). |
| … | `020_existing_customer_access_requests.sql` | Self-serve “existing client” access request queue. |

After migrations, regenerate or align `web/types/database.ts` if you use generated types elsewhere.

## Environment variables

Authoritative **names and comments** live in `web/.env.local.example`. Grouped summary:

- **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Site:** `NEXT_PUBLIC_SITE_URL` (used in emails, redirects, Stripe success URL).
- **Stripe:** secret + publishable keys; optional `STRIPE_ONBOARDING_DEPOSIT_CENTS`, `STRIPE_CONSULTATION_CENTS`.
- **Resend:** `RESEND_API_KEY`, `RESEND_FROM_EMAIL` — required for **outbound** automation (nurture, abandon, booking, post-filing, portal invites). If unset, the app skips enqueueing those emails so nothing fails loudly pre-domain.
- **Staff alerts:** `STAFF_NOTIFY_EMAILS` — comma-separated inboxes emailed when someone submits an existing-client portal access request (`/existing-customer`).
- **Vercel cron:** `CRON_SECRET` — must match what Vercel sends as `Authorization: Bearer …` when the cron fires. If unset, the cron route returns a safe skipped JSON response.
- **Cal.com webhook:** `CALCOM_WEBHOOK_SECRET` — Bearer on `POST /api/webhooks/calcom`. Optional until webhooks are configured.
- **Optional marketing:** `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_META_PIXEL_ID` (consent-gated), `NEXT_PUBLIC_GOOGLE_REVIEW_URL` (completion emails).
- **Embed:** `NEXT_PUBLIC_CALCOM_USERNAME` for the scheduler iframe.

## Vercel cron (Hobby vs Pro)

- **Hobby:** at most **one** cron invocation per day. Current schedule in `web/vercel.json`: `0 14 * * *` (daily, 14:00 UTC — Vercel may run anytime within that hour).
- **Pro:** you may switch to a more frequent expression (e.g. hourly) if email timing needs it; redeploy after changing `vercel.json`.

## Product flows (quick map)

- **Homepage:** journey strip under hero; lead magnet compact in **marketing footer** (`source=homepage_footer`); full section variant still available for reuse.
- **Get started:** discovery (“Sound familiar”) → plan page with complexity tier and deposit/consult choice → Stripe → success → signup (quote token) → portal with optional `?onboarding=1` after email confirm.
- **Email queue:** rows in `scheduled_emails`; cron processes due rows, sends via Resend when configured. Post-filing sequences enqueue when staff sets return to **filed** or **complete** (`dashboard/actions.ts`).
- **Existing client portal access:** Public form at `/existing-customer` → row in `existing_customer_access_requests` → staff email alert → staff **Invites** console (`/admin/access-invites`) approve/deny → **Send portal invite** emails `/signup?ec={token}` (token stored hashed only). Signup must use the same email as the invite.

## Useful in-app checks

- **`/admin/settings`** — Deploy sweep: which env groups are present (values never shown).

## Git remote

- Default remote for this client project: `origin` → `ricks2` GitHub repo (confirm with `git remote -v`).
