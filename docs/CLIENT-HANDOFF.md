# Rick Accounting — Client Handoff Guide

**Prepared for:** Rick Accounting And Tax Services Inc.  
**Prepared by:** Seraph Digital  
**Last updated:** July 2, 2026  

This document is the **complete transfer playbook** for the Rick Accounting website, client portal, staff console, database, and hosting. Follow the steps in order. You do not need to understand software development to complete most of this — each section tells you exactly where to click and what to paste.

> **Setting up your own GitHub + Vercel + Supabase from scratch?** Use **[GET-IT-LIVE.md](./GET-IT-LIVE.md)** first — it is written for non-technical readers. This file is the detailed technical reference.

---

## START HERE — 10-minute overview

### What you are receiving

| Piece | What it does | Where it lives |
|-------|----------------|----------------|
| **Website + portal** | Marketing site, client login, document upload, messaging | **Vercel** (hosts the app) |
| **Database + login system** | User accounts, tax data, documents metadata, security rules | **Supabase** |
| **Source code** | The actual program | **GitHub** repo |
| **Payments** | Onboarding deposits and consultation fees | **Stripe** |
| **Email** | Automated and transactional emails | **Resend** |
| **Scheduling embed** | Book-a-call widget | **Cal.com** |
| **AI worker (optional)** | Bookkeeping/tax agent processing | **Railway** (`Ricks-Agent/`) |
| **Agent email alerts (optional)** | Staff notifications when agents finish | **n8n** on Railway |

### How they connect

```
GitHub (code)
    ↓ auto-deploy on push to main
Vercel (website)  ←→  Supabase (database, auth, file storage)
    ↓                         ↑
Stripe / Resend / Cal.com     Railway worker (Ricks-Agent) polls Supabase
```

### Production identifiers (from build records)

Fill in your own values in the **Credential worksheet** below as you take ownership. These are the project names Seraph used during development:

| Service | Name / ID |
|---------|-----------|
| GitHub repo | `thekeyond-design/ricks2` |
| Vercel project | `ricks-accounting` (`prj_S2xS6F9tEAYXuOv1Dpum3ARk9s4t`) |
| Vercel team | `team_fIep0LEo0BCV23KckKTlXmKp` |
| Supabase project | `ricks-accounting` — ref `xcxrqildtzkozcybpizy` (region `us-west-2`) |
| Production domain (target) | `https://ricksaccounting.com` |
| Vercel default URL | `https://ricks-accounting.vercel.app` |
| n8n instance (if used) | `https://n8n-production-9fe0.up.railway.app` |

### Recommended order of work

1. **Seraph** completes Part A (transfer ownership + hand you a filled credential sheet).  
2. **You** create any missing accounts (GitHub org, Vercel team, Supabase org).  
3. Accept transfers for GitHub → Supabase → Vercel.  
4. Set up Stripe, Resend, domain DNS.  
5. Paste all environment variables into Vercel (and Railway if using agents).  
6. Run the smoke tests at the bottom.  
7. Seraph removes their access (Part A, final step).

**Time estimate:** 2–4 hours if accounts already exist; one sitting is fine.

---

## Credential worksheet

Copy this section into a password manager (1Password, Bitwarden, etc.). **Do not email these values in plain text.**

| Item | Where to get it | Your value |
|------|-----------------|------------|
| GitHub login (owner) | github.com | |
| Vercel login (owner) | vercel.com | |
| Supabase login (owner) | supabase.com | |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API (publishable) | |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API (secret — server only) | |
| `STAFF_CONSOLE_SEGMENT` | Seraph hands this to you OR generate: `openssl rand -hex 16` | |
| Staff console URL | `https://YOUR-DOMAIN/console/YOUR-SEGMENT/admin/dashboard` | |
| `CRON_SECRET` | Generate random 32+ chars | |
| `CALCOM_WEBHOOK_SECRET` | Generate random 32+ chars | |
| `STRIPE_SECRET_KEY` | Stripe Dashboard → Developers → API keys (live) | |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Same page (live publishable) | |
| `RESEND_API_KEY` | Resend Dashboard | |
| `RESEND_FROM_EMAIL` | e.g. `noreply@ricksaccounting.com` | |
| `STAFF_NOTIFY_EMAILS` | Comma-separated staff inboxes | |
| `NEXT_PUBLIC_SITE_URL` | `https://ricksaccounting.com` | |
| `NEXT_PUBLIC_CALCOM_USERNAME` | Cal.com username (embed) | |
| OpenAI key (agents) | platform.openai.com | |
| Railway project URL (agents) | Railway dashboard | |
| Domain registrar login | GoDaddy / Namecheap / etc. | |

---

# Part A — Seraph transfer checklist (developer)

*Seraph: complete this before sending the client Part B. Check each box.*

### A1. Sanitize the repo

- [ ] Confirm `web/.env.local`, `Ricks-Agent/.env`, and any other secret files are **not** committed (`git log` / `.gitignore`).
- [ ] Confirm `web/.env.local.example` is up to date (names only, no real keys).
- [ ] Push latest `main` to GitHub.

### A2. Export a credential packet for the client

Provide (secure channel — password manager share, in person, encrypted zip):

- [ ] Filled **Credential worksheet** (above) OR a 1Password vault share.
- [ ] `STAFF_CONSOLE_SEGMENT` value currently on Vercel.
- [ ] List of Supabase **staff/admin user emails** and who each person is.
- [ ] Stripe mode (test vs live) and which products/prices map to onboarding.
- [ ] Resend verified domain status.
- [ ] Domain registrar + DNS login (or instructions if client already owns it).

### A3. Transfer GitHub

1. Go to **github.com/thekeyond-design/ricks2 → Settings → General → Danger Zone → Transfer ownership**.
2. Transfer to the client’s GitHub user or organization.
3. Client must **accept** the transfer email within the time limit.
4. After acceptance, add yourself as **Read** collaborator only if ongoing support is agreed — otherwise remove yourself.

### A4. Transfer Supabase

**Option 1 — Transfer project (preferred)**  
Supabase Dashboard → Organization → **Transfer project** to client’s Supabase organization.

**Option 2 — Add client as Owner**  
Project → Settings → Team → invite client email as **Owner**. After they confirm access, downgrade/remove Seraph.

After transfer, tell the client to **rotate API keys** (Settings → API → regenerate publishable + secret service role), then update Vercel env vars.

### A5. Transfer Vercel

**Option 1 — Transfer project**  
Vercel → Project `ricks-accounting` → Settings → **Transfer Project** to client team.

**Option 2 — Client re-imports**  
Client creates new Vercel project, connects their GitHub repo, sets **Root Directory = `web`**, copies all env vars from your export, redeploys. You delete the old project after cutover.

Confirm these Vercel settings before handoff:

- [ ] **Root Directory:** `web`
- [ ] **Production branch:** `main`
- [ ] **Framework:** Next.js (auto-detected)
- [ ] All env vars from `web/.env.local.example` set for **Production**
- [ ] Cron job visible under **Crons** tab (from `web/vercel.json`)

### A6. Transfer third-party services

| Service | Action |
|---------|--------|
| **Stripe** | Add client as team admin on **their** Stripe account; swap API keys in Vercel if keys change |
| **Resend** | Transfer team ownership or create new Resend account under client email; re-verify domain |
| **Cal.com** | Transfer account or create new; update `NEXT_PUBLIC_CALCOM_USERNAME` + webhook secret |
| **Railway** | Transfer `Ricks-Agent` + n8n projects, or client redeploys from repo |
| **Domain** | Transfer registrar account OR update nameservers to client control |

### A7. Post-transfer cleanup (Seraph)

- [ ] Remove Seraph emails from GitHub, Vercel, Supabase, Stripe, Resend, Railway.
- [ ] Revoke any personal API tokens used for this project.
- [ ] Delete local `.env.local` copies with production secrets.
- [ ] Send client the link to this doc: `docs/CLIENT-HANDOFF.md`.

---

# Part B — Client setup guide (step by step)

## B1. Create owner accounts (if you do not have them)

Create one **primary owner email** you control (e.g. `office@ricksaccounting.com`) and use it for:

1. **GitHub** — [github.com/signup](https://github.com/signup) — create an **Organization** (recommended) named e.g. `ricks-accounting`.
2. **Vercel** — [vercel.com/signup](https://vercel.com/signup) — create a **Team** (Hobby works to start; Pro if you need more frequent cron or heavier traffic).
3. **Supabase** — [supabase.com](https://supabase.com) — create an **Organization**.
4. **Stripe** — [stripe.com](https://stripe.com) — business account under Rick Accounting.
5. **Resend** — [resend.com](https://resend.com) — for sending email from your domain.

Accept the GitHub repo transfer from Seraph when the email arrives.

---

## B2. GitHub — connect and protect the code

1. Open your repo (after transfer): `github.com/YOUR-ORG/ricks2`.
2. **Settings → Collaborators** — remove Seraph if support period ended; keep only people who need access.
3. **Settings → Branches → Add branch protection rule** for `main`:
   - Require a pull request before merging (optional for solo operator).
   - Do not allow force pushes.
4. **Settings → Code security** — enable Dependabot alerts.

**Repo layout (what lives where):**

| Path | Purpose |
|------|---------|
| `web/` | The live website (this is what Vercel deploys) |
| `web/supabase/migrations/` | Database change scripts (already applied on production; keep for records) |
| `Ricks-Agent/` | Background AI worker (optional; deploys to Railway) |
| `docs/` | Internal guides including this file |

---

## B3. Supabase — database, login, and files

### B3.1 Accept project ownership

Accept the Supabase project transfer from Seraph. You should see project **`ricks-accounting`** (ref `xcxrqildtzkozcybpizy`).

### B3.2 Rotate API keys (do this immediately)

1. Supabase Dashboard → **Project Settings → API**.
2. Click **Regenerate** for the **publishable (anon)** key and the **secret (service_role)** key.
3. Save both — you will paste them into Vercel in section B5.

### B3.3 Authentication settings

Supabase → **Authentication → Providers → Email**:

- [ ] **Confirm email** enabled for new signups.
- [ ] **Leaked password protection** enabled (HaveIBeenPwned check).
- [ ] **Minimum password length** — recommend 12+ characters.

Supabase → **Authentication → URL configuration**:

- **Site URL:** `https://ricksaccounting.com` (or your production domain).
- **Redirect URLs:** add:
  - `https://ricksaccounting.com/**`
  - `https://ricks-accounting.vercel.app/**` (keep until custom domain is live)
  - `http://localhost:3000/**` (only if someone develops locally)

### B3.4 Enable MFA for staff (strongly recommended)

Supabase → **Authentication → MFA** → enable TOTP.

Then each staff member: sign in → account settings → enroll authenticator app.

### B3.5 Storage bucket

Confirm a private bucket named **`client-documents`** exists.

Documents are stored under `{userId}/filename`. Clients can only access their own folder; staff can access all.

If uploads fail for new environments, ask Seraph or run migration `web/supabase/migrations/016_storage_client_documents_policies.sql` in **SQL Editor** (only if not already applied).

### B3.6 Database migrations (verify, do not blindly re-run)

Production should **already** have the schema. Do **not** re-run all SQL files unless Seraph confirms a gap.

**Source of truth:** `web/supabase/migrations/` (apply in numeric order if ever needed on a fresh database):

| # | File | Purpose |
|---|------|---------|
| 1 | `003_realtime_publication.sql` | Live notification updates |
| 2 | `004_audit_log_staff_insert.sql` | Staff audit logging |
| 3 | `005_intake_snapshots.sql` | Discovery / intake persistence |
| 4 | `006_onboarding_quotes.sql` | Paid quote before signup |
| 5 | `007_lead_magnet_captures.sql` | Homepage lead magnet |
| 6 | `008_email_automation.sql` | Scheduled email queue |
| 7 | `009_staff_role_lock.sql` | Prevents self-promotion to staff |
| 8 | `010_existing_customer_invites.sql` | Invite tokens for existing clients |
| 9 | `011_agent_platform_import_export.sql` | AI import/export tables |
| 10 | `012_input_gates.sql` | Agent paused/blocked/fraud gates |
| 11 | `013_security_layer.sql` | Consents, audit hash chain, incidents |
| 12 | `014_tax_advisory_agent_kind.sql` | Third agent type |
| 13 | `015_clients_profile_unique.sql` | One client folder per user |
| 14 | `015_client_bookkeeping_mode.sql` | QuickBooks vs full-agent mode |
| 15 | `016_storage_client_documents_policies.sql` | **Critical** — file storage security |
| 16 | `017_export_artifacts_client_approved_read.sql` | Client-visible approved exports |
| 17 | `018_client_onboarding_profile.sql` | Post-payment onboarding fields |
| 18 | `019_client_tax_location_profile.sql` | State/location for filing |
| 19 | `020_existing_customer_access_requests.sql` | `/existing-customer` request queue |
| 20 | `021_document_purpose.sql` | Document purpose labels |

**Quick health check:** Supabase → **Table Editor** — you should see tables like `profiles`, `clients`, `documents`, `tax_returns`, `agent_runs`, `scheduled_emails`.

### B3.7 Billing

Supabase → **Organization → Billing** — attach the client’s payment method. Free tier limits apply; production with real clients typically needs a paid plan.

---

## B4. Vercel — host the website

### B4.1 Accept project or connect GitHub

**If Seraph transferred the project:** accept the invite in email, open project `ricks-accounting`.

**If starting fresh:**

1. Vercel → **Add New → Project**.
2. Import your GitHub repo.
3. **Root Directory:** click Edit → set to **`web`** (required — the app is not at repo root).
4. Framework: Next.js. Deploy.

### B4.2 Environment variables

Vercel → Project → **Settings → Environment Variables**.

Add every variable below for **Production** (and Preview if you use preview URLs). Copy names exactly.

#### Required — site will break without these

| Variable | Example / notes |
|----------|-------------------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `sb_publishable_...` |
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_secret_...` — **never** prefix with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | `https://ricksaccounting.com` — must include `https://` |
| `STAFF_CONSOLE_SEGMENT` | 16+ random chars, e.g. from `openssl rand -hex 16` |
| `STRIPE_SECRET_KEY` | `sk_live_...` for production |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_...` |
| `RESEND_API_KEY` | `re_...` |
| `RESEND_FROM_EMAIL` | Must match verified Resend domain |
| `STAFF_NOTIFY_EMAILS` | e.g. `office@ricksaccounting.com,frontdesk@...` |

#### Required for automation — set before relying on emails/cron

| Variable | Notes |
|----------|-------|
| `CRON_SECRET` | Random 32+ characters. Vercel cron sends `Authorization: Bearer <this value>` daily. |
| `CALCOM_WEBHOOK_SECRET` | Random string; Cal.com webhook uses Bearer auth |

#### Optional — pricing overrides (defaults in code if unset)

| Variable | Default |
|----------|---------|
| `STRIPE_ONBOARDING_DEPOSIT_CENTS` | `19900` ($199.00) |
| `STRIPE_CONSULTATION_CENTS` | `4900` ($49.00) |

#### Optional — marketing & embeds

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_CALCOM_USERNAME` | Cal.com embed username (`ricks-accounting`) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics (loads only after cookie consent) |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta Pixel (consent-gated) |
| `NEXT_PUBLIC_GOOGLE_REVIEW_URL` | Link in post-filing thank-you emails |

#### Optional — AI agent push mode

| Variable | Purpose |
|----------|---------|
| `RICKS_AGENT_URL` | Railway worker URL if using HTTP dispatch |
| `AGENT_WEBHOOK_SECRET` | Must match Railway worker |

#### Optional — data retention (leave OFF until lawyer approves)

| Variable | Purpose |
|----------|---------|
| `PORTAL_RETENTION_ENABLED` | Set to `true` only after legal sign-off — deletes old portal documents/messages after 7 months |

After saving env vars → **Deployments → Redeploy** latest production build.

### B4.3 Cron job

Vercel → **Crons** — should show:

- Path: `/api/cron/email-automation`
- Schedule: `0 14 * * *` (once daily, 14:00 UTC)

**Hobby plan:** only one cron run per day. Upgrade to Pro for more frequent schedules.

Without `CRON_SECRET`, the cron safely skips (emails in queue will not send).

### B4.4 Custom domain

1. Vercel → **Settings → Domains** → Add `ricksaccounting.com` and `www.ricksaccounting.com`.
2. At your domain registrar, add the DNS records Vercel shows (usually `A` + `CNAME`).
3. Wait for SSL (automatic, usually under an hour).
4. Update `NEXT_PUBLIC_SITE_URL` to `https://ricksaccounting.com` and redeploy.
5. Update Supabase redirect URLs (B3.3).

### B4.5 Billing

Vercel → Team → **Billing** — attach client payment method.

---

## B5. Stripe — payments

1. Log into **Stripe Dashboard** (live mode toggle ON for production).
2. **Developers → API keys** — copy live **Secret** and **Publishable** keys into Vercel env vars.
3. Confirm business name shows as **Rick Accounting And Tax Services Inc.** on Checkout (configured in code on the plan page).
4. **Settings → Customer emails** — enable receipts if desired.

**Client flow:** Home → Get Started → Plan → Stripe Checkout → Success → Signup → Portal.

No card numbers touch your server — Stripe Checkout handles PCI.

---

## B6. Resend — email

1. Create / take ownership of Resend account.
2. **Domains → Add domain** → `ricksaccounting.com`.
3. Add the DNS records Resend gives you (SPF, DKIM) at your registrar.
4. Wait for verification (green check).
5. Create API key → paste as `RESEND_API_KEY` in Vercel.
6. Set `RESEND_FROM_EMAIL=noreply@ricksaccounting.com` (or your verified address).

**Emails sent by the system include:** onboarding nurture, booking reminders, portal invites, existing-customer access alerts, post-filing sequences.

If `RESEND_API_KEY` is missing, the site still works — it just skips sending emails quietly.

---

## B7. Cal.com — scheduling

1. Create or take over Cal.com account with username **`ricks-accounting`** (or update `NEXT_PUBLIC_CALCOM_USERNAME`).
2. Embed appears on portal schedule page and can be added to marketing contact page.
3. **Webhooks** (optional): point to `https://ricksaccounting.com/api/webhooks/calcom` with header `Authorization: Bearer YOUR_CALCOM_WEBHOOK_SECRET` (same value as Vercel env var).

---

## B8. Railway — AI agents (optional)

Only needed if you use the **bookkeeping / tax / advisory agents** in the staff console.

### B8.1 Deploy Ricks-Agent

1. Railway → **New Project → Deploy from GitHub repo** → select `Ricks-Agent/` folder (or deploy repo with root path).
2. Set environment variables:

| Variable | Required |
|----------|----------|
| `SUPABASE_URL` | Same as `NEXT_PUBLIC_SUPABASE_URL` |
| `SUPABASE_SERVICE_ROLE_KEY` | Same service role key |
| `OPENAI_API_KEY` | Your OpenAI key |
| `AI_PROVIDER` | `openai` (default) |
| `AGENT_MODE` | `worker` (default — polls database) |
| `N8N_API_URL` | Optional — n8n base URL for staff alert emails |
| `N8N_API_KEY` | Optional |
| `FRAUD_ALERT_EMAIL` | Email for fraud alerts |
| `AGENT_WEBHOOK_SECRET` | If using HTTP mode |

3. Start command: `node dist/index.js` (see `Ricks-Agent/railway.json`).
4. **Only one worker** should poll at a time (do not run duplicate pollers).

Full runbook: `Ricks-Agent/PRODUCTION_RUNBOOK.md`.

### B8.2 n8n workflows (optional)

If using agent completion emails, see `docs/N8N-WORKFLOWS.md`:

- Replace `REPLACE_WITH_RESEND_API_KEY` in each workflow’s HTTP node.
- Update staff email addresses in Code nodes.
- Confirm webhooks: bookkeeping, tax, advisory, fraud alert.

---

## B9. Staff users — how to add your team

Public signup **always creates client accounts**. Staff must be provisioned manually.

### Create a staff or admin user

1. Supabase → **Authentication → Users → Add user** (email + temporary password, or send invite).
2. Supabase → **Table Editor → profiles** → find the new user’s row.
3. Set **`role`** to `staff` or `admin`:
   - `staff` — day-to-day console access.
   - `admin` — can reveal Resend API key in deploy sweep UI.
4. Tell them the **staff console URL** (not public):

```
https://ricksaccounting.com/console/YOUR_STAFF_CONSOLE_SEGMENT/sign-in
```

Replace `YOUR_STAFF_CONSOLE_SEGMENT` with the value of `STAFF_CONSOLE_SEGMENT` from Vercel.

**Bookmark this URL.** The old `/admin` path returns 404 on purpose.

Staff help page on the marketing site: `/staff` (explains the private URL — does not reveal the segment).

### Invite existing clients to the portal

Staff console → **Access Invites**:

- Approve/deny requests from `/existing-customer`.
- Send portal invite emails (`/signup?ec=...`).

---

## B10. Important URLs reference

| URL | Who | Purpose |
|-----|-----|---------|
| `/` | Public | Marketing homepage |
| `/login` | Clients | Portal login |
| `/portal/dashboard` | Clients | Client home (requires login) |
| `/get-started` | Public | New client onboarding funnel |
| `/existing-customer` | Public | Existing clients request portal access |
| `/staff` | Public | Explains staff login (no secret URL) |
| `/console/{segment}/sign-in` | Staff | Staff login |
| `/console/{segment}/admin/dashboard` | Staff | Staff home |
| `/console/{segment}/admin/clients` | Staff | Client folders |
| `/console/{segment}/admin/access-invites` | Staff | Portal invites + access requests |
| `/console/{segment}/admin/agents` | Staff | AI agent queue |
| `/console/{segment}/admin/settings` | Staff | Office settings (UI toggles are preview-only) |

---

## B11. Daily operations (quick reference)

| Task | Where |
|------|-------|
| Check new client messages | Staff console → Clients |
| Review access requests | Staff console → Access Invites |
| Change return status (triggers post-filing emails) | Client folder → Return status dropdown |
| Send portal invite | Access Invites → Send portal invite |
| Queue AI agent run | Client folder → Agent dock |
| Approve agent output for client | Client folder → Approve (publishes message) |
| See if env vars are configured | Staff console → Settings (deploy sweep section when present) |
| Deploy code changes | Push to `main` on GitHub → Vercel auto-deploys |

More detail: `docs/OPERATIONS.md`.

---

## B12. Smoke test — run after transfer

Do these in order on **production** with a test client account and a staff account.

### Platform

- [ ] Homepage loads at `https://ricksaccounting.com`
- [ ] HTTPS padlock shows; no certificate warnings
- [ ] `/admin` returns 404 (expected)
- [ ] Staff console URL with correct segment loads sign-in

### Client journey

- [ ] Get Started → Plan page shows deposit/consultation prices
- [ ] Stripe Checkout completes (use live test card only in test mode; real card in live mode)
- [ ] Signup with quote token works; confirmation email arrives
- [ ] Portal dashboard loads after login
- [ ] Upload a test document (consent checkbox required)
- [ ] Client cannot see another client’s data (create two test accounts if possible)

### Staff journey

- [ ] Staff sign-in at private console URL works
- [ ] Client list loads
- [ ] Can open a client folder, view documents
- [ ] Can send portal invite from Access Invites
- [ ] Existing customer form at `/existing-customer` sends staff alert email

### Automation

- [ ] Vercel Crons log shows successful run after `CRON_SECRET` set
- [ ] Test email sends via Resend (trigger invite or wait for cron)
- [ ] Cal.com embed loads on portal schedule page

### Agents (if enabled)

- [ ] Queue a test agent run; worker picks it up (status moves from `queued` → `running` → `completed`)
- [ ] Approve run; client sees message in portal
- [ ] Fraud/blocked runs do not expose internal details to client

---

## B13. Known limitations (as of handoff)

These are documented open items — not blockers for controlled use with existing clients, but you should know about them:

| Item | Status | Action |
|------|--------|--------|
| `CRON_SECRET` was missing on prod at last audit | Fix by setting env + redeploy | B4.2 |
| Storage RLS migration `016` | Must be applied on production DB | B3.6 |
| `PORTAL_RETENTION_ENABLED` | Off by default | Do not enable until lawyer approves 7-month deletion |
| Admin Settings page toggles | UI preview only — not wired to database | Ignore Save button |
| Stripe webhook signature verification | Not implemented — relies on Checkout success page | Add webhook handler if you need stronger payment confirmation |
| Content-Security-Policy header | Not yet added | Optional hardening |
| Privacy / Terms pages | Exist but need legal review before broad marketing | Have attorney review |

Full register: `docs/LAUNCH-READINESS.md`, `docs/SECURITY-CHECKLIST.md`.

---

## B14. Monthly / quarterly maintenance

| Frequency | Task |
|-----------|------|
| Weekly | Glance at Vercel deployment status; check Supabase auth logs for odd sign-ins |
| Monthly | Review Dependabot/npm security alerts on GitHub |
| Monthly | Confirm Stripe payouts and Resend deliverability |
| Quarterly | Rotate `CRON_SECRET`, webhook secrets, and service role key if policy requires |
| Quarterly | Supabase backup restore drill (Supabase dashboard → Backups) |
| As needed | npm dependency updates in `web/` — test on preview before merging to `main` |

---

## B15. Getting help

| Issue | First step |
|-------|------------|
| Site down | Vercel → Deployments → check failed build logs |
| Login broken | Supabase → Authentication → check URL config and user exists |
| Emails not sending | Verify Resend domain + `RESEND_API_KEY` in Vercel; check cron logs |
| Payments fail | Stripe Dashboard → Logs; verify live keys in Vercel |
| File upload fails | Supabase Storage policies (migration 016); bucket `client-documents` |
| Agent stuck | Railway logs; see `Ricks-Agent/PRODUCTION_RUNBOOK.md` |

**Seraph Digital support:** [Agree terms with Seraph separately — handoff doc does not include ongoing support unless contracted.]

---

## Appendix A — All environment variables (copy-paste list)

Use this when bulk-adding to Vercel. See `web/.env.local.example` for inline comments.

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
STAFF_NOTIFY_EMAILS=
CRON_SECRET=
CALCOM_WEBHOOK_SECRET=
NEXT_PUBLIC_CALCOM_USERNAME=
NEXT_PUBLIC_SITE_URL=
STAFF_CONSOLE_SEGMENT=
NEXT_PUBLIC_GOOGLE_REVIEW_URL=
NEXT_PUBLIC_GA_MEASUREMENT_ID=
NEXT_PUBLIC_META_PIXEL_ID=
RICKS_AGENT_URL=
AGENT_WEBHOOK_SECRET=
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_ONBOARDING_DEPOSIT_CENTS=
STRIPE_CONSULTATION_CENTS=
PORTAL_RETENTION_ENABLED=
```

---

## Appendix B — Related internal docs

| Document | Contents |
|----------|----------|
| [AI-AGENTS-GUIDE.md](./AI-AGENTS-GUIDE.md) | Plain-English guide to the AI agents — what they do, editing their instructions, AI billing/"credits," rebuilding from scratch |
| [OPERATIONS.md](./OPERATIONS.md) | Migrations summary, cron, product flows |
| [INTEGRATIONS-GUIDE.md](./INTEGRATIONS-GUIDE.md) | Supabase/Vercel/GitHub checklists |
| [SECURITY.md](./SECURITY.md) | What must stay server-only |
| [SECURITY-CHECKLIST.md](./SECURITY-CHECKLIST.md) | Full security matrix |
| [LAUNCH-READINESS.md](./LAUNCH-READINESS.md) | Pre-launch audit and go/no-go |
| [N8N-WORKFLOWS.md](./N8N-WORKFLOWS.md) | Agent notification workflows |
| [Ricks-Agent/PRODUCTION_RUNBOOK.md](../Ricks-Agent/PRODUCTION_RUNBOOK.md) | AI worker operations |

---

## Appendix C — Local development (optional)

Only needed if someone technical maintains the site on a computer.

```bash
cd web
cp .env.local.example .env.local
# Fill in .env.local with dev/staging keys
npm install
npm run dev
# Open http://localhost:3000
```

Never commit `.env.local`. Production secrets belong only in Vercel (and Railway for the worker).

---

*End of handoff guide. Keep this file in the repo so future staff and developers can onboard from one place.*
