# Security reference

For a **line-by-line checklist** mapped to your production readiness matrix (MFA, sessions, RLS, agents, compliance), see **[SECURITY-CHECKLIST.md](./SECURITY-CHECKLIST.md)**.

## Secrets and config files

- **Never commit** `web/.env.local`, `.env`, or any file that holds real keys. Use `web/.env.local.example` as the only tracked template.
- **Never expose** `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `RESEND_API_KEY`, `CRON_SECRET`, or `CALCOM_WEBHOOK_SECRET` to the browser. They must not use the `NEXT_PUBLIC_` prefix.
- **Supabase anon key** is public by design; **service role** bypasses RLS and must run only in server routes, Server Actions, and cron — never in client components.

## Server-only surfaces (high risk if misused)

These routes or actions use the **admin** Supabase client or other privileged APIs:

| Area | Path / location | Notes |
|------|-----------------|--------|
| Lead magnet | `POST /api/lead-magnet` | Rate limited; inserts PII; honeypot field `website` must stay empty. |
| Intake snapshot | `POST /api/intake-snapshot` | Rate limited; discovery persistence. |
| Consultation prep | `POST /api/consultation-prep` | Rate limited; precall form storage. |
| Email cron | `GET /api/cron/email-automation` | Requires `Authorization: Bearer $CRON_SECRET`. No-op if secret unset (safe deploy). |
| Cal.com webhook | `POST /api/webhooks/calcom` | Requires `Authorization: Bearer $CALCOM_WEBHOOK_SECRET`. Returns skipped if secret unset. |
| Signup gate | `web/app/(auth)/signup/actions.ts` | Confirms paid quote before `signUp`. |
| Return status | `web/app/(admin)/admin/dashboard/actions.ts` | **Staff/admin only**; triggers post-filing email queue. |

Treat any new `createAdminClient()` usage the same way: validate caller, minimize data returned, and avoid logging payloads that contain PII.

## Authentication and authorization

- **Portal and admin** layouts rely on Supabase session + `profiles.role`. Do not rely on URL hiding alone for sensitive actions.
- **Client signup** remains gated by **paid** `onboarding_quotes` and quote token in the signup flow.
- **Cron and webhooks** must not be callable without their shared secrets in production once you enable them.

## Payments

- Stripe Checkout is created server-side; success handling validates session metadata against the quote token. Keep webhook signing (if you add Stripe webhooks later) verified before trusting events.

## Marketing measurement

- Google Analytics and Meta Pixel IDs are **optional** `NEXT_PUBLIC_*` vars. Scripts load **only after** explicit consent from the marketing footer banner (`MarketingConsentGate`). Do not load trackers before consent.

## Database

- **RLS** is enabled on marketing and automation tables (e.g. `lead_magnet_captures`, `precall_submissions`, `scheduled_emails`); client JWTs should not gain broad access. Inserts for captures go through the **service role** in API routes, not anonymous Supabase clients.

## Dependency and repo hygiene

- Lockfile and CI should pin dependency updates; review changes that touch auth, cookies, or middleware.
