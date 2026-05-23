# Launch Readiness Report — Rick Accounting

**Date:** May 23, 2026  
**Scope:** Marketing site, client portal, staff console, Supabase, Vercel, Ricks-Agent worker  
**Recommendation:** **Go with conditions** (see §6)

---

## Executive summary

The platform is close to launch for a controlled beta (existing clients + staff). **Do not treat production as fully hardened** until the launch blockers below are closed. Agents are stress-testable; the web app has solid foundations (RLS on core tables, signup gates, security headers, consent capture, rate limits on key writes).

**Live probes (May 23, 2026):**

| Check | Result |
|-------|--------|
| Production URL | `https://ricks-accounting.vercel.app` — up, HSTS + frame deny present |
| `CRON_SECRET` on production | **Not set** — `/api/cron/email-automation` returns `200` with `skipped` (fixed in code to `503` on next deploy; **set env + redeploy**) |
| Vercel project linked | `ricks-accounting` (`prj_S2xS6F9tEAYXuOv1Dpum3ARk9s4t`) |
| Supabase project (prior MCP audit) | `ricks-accounting` — ref `xcxrqildtzkozcybpizy`, RLS enabled on public tables |

---

## 1. Live Supabase verification

### 1.1 Project & schema (from prior integration audit + repo)

| Item | Status | Notes |
|------|--------|--------|
| Project | OK | `xcxrqildtzkozcybpizy` (us-west-2) |
| RLS on core tables | OK | `profiles`, `clients`, `documents`, `tax_returns`, `messages`, `agent_runs`, etc. |
| Migration tracks | **Drift risk** | Two folders: `supabase/migrations/` (8 files) and `web/supabase/migrations/` (16 files). **Apply from `web/supabase/migrations/`** as source of truth; keep root track in sync. |
| `015_clients_profile_unique` | **Verify applied** | One folder per profile; dedupe merge |
| `016_storage_client_documents_policies` | **Apply before launch** | New in repo — codifies Storage RLS (was dashboard-only) |
| `scheduled_emails` RLS, no policies | Expected | Service-role only queue |
| Leaked password protection | **Dashboard** | Enable in Auth settings |
| MFA for staff | **Dashboard** | Enable TOTP for all staff/admin accounts |

### 1.2 Storage (`client-documents`)

| Item | Status |
|------|--------|
| Bucket private | Required |
| Path pattern | `{userId}/{filename}` in upload UI |
| Policies in repo | **Added** `016_storage_client_documents_policies.sql` — run in SQL Editor or `supabase db push` |

**Manual test after migration:**

1. Client A uploads → only Client A can download via Storage API.  
2. Client B cannot list/read Client A’s prefix.  
3. Staff user can read all objects.

### 1.3 Auth

| Item | Action |
|------|--------|
| Email confirmation | Confirm enabled for portal signup |
| Staff provisioning | Manual only — no self-serve admin signup |
| `handle_new_user` forces `role = client` | Migration `009_staff_role_lock` |
| **Staff metadata escalation** | **Fixed in code** — removed JWT `user_metadata.role` fallback in `web/lib/staff-access.ts` |

### 1.4 Advisors (historical MCP)

- WARN: `handle_new_user` / `rls_auto_enable` callable via PostgREST — review EXECUTE grants with DB owner.  
- WARN: Leaked password protection off — turn on.  
- INFO: `set_updated_at` search_path — low priority.

---

## 2. Live Vercel verification

### 2.1 Project

| Item | Value |
|------|--------|
| Project | `ricks-accounting` |
| Org | `team_fIep0LEo0BCV23KckKTlXmKp` |
| Root directory | Should be **`web`** in Vercel Git settings |
| Cron | `web/vercel.json` — daily `0 14 * * *` → `/api/cron/email-automation` |

### 2.2 Production headers (probed)

Present on `https://ricks-accounting.vercel.app`:

- `Strict-Transport-Security` (2y, includeSubDomains)  
- `X-Frame-Options: DENY`  
- `X-Content-Type-Options: nosniff`  
- `Referrer-Policy: strict-origin-when-cross-origin`  
- `Permissions-Policy` (camera/mic/geo restricted)

**Missing:** Content-Security-Policy (post-launch hardening).

### 2.3 Environment variables (production checklist)

Set in **Vercel → Production** (never expose service role to client):

| Variable | Required | Notes |
|----------|----------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server only |
| `NEXT_PUBLIC_SITE_URL` | Yes | Production domain |
| `STAFF_CONSOLE_SEGMENT` | Yes | 16+ char secret path |
| `CRON_SECRET` | **Yes — currently missing on prod** | Random 32+ chars; redeploy after set |
| `CALCOM_WEBHOOK_SECRET` | Yes if using Cal webhooks | |
| `STRIPE_SECRET_KEY` / publishable | Yes for paid onboarding | Use live keys for prod |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Yes for email automation | Domain verified |
| `PORTAL_RETENTION_ENABLED` | Optional | Default **off** until legal approves 7-month deletion |

### 2.4 Cron / webhook behavior

| Endpoint | Without secret (prod today) | After deploy + env |
|----------|----------------------------|---------------------|
| `/api/cron/email-automation` | Was `200 skipped` | `503` if missing; `401` if wrong Bearer; `200` when authorized |
| `/api/webhooks/calcom` | Was `200 skipped` | `503` if missing in production |

**Action:** Generate `CRON_SECRET`, add to Vercel Production, redeploy, verify cron job succeeds in Vercel → Crons logs.

### 2.5 Deployment protection

- Enable **Vercel Authentication** on Preview deployments (tax data).  
- Confirm production domain + HTTPS only.

---

## 3. Security & compliance register

### Launch blockers (must fix before general public launch)

| ID | Severity | Issue | Fix | Status |
|----|----------|-------|-----|--------|
| SEC-01 | **Critical** | JWT metadata could grant staff access | Removed metadata fallback in `staff-access.ts` | **Fixed in repo** |
| SEC-02 | **Critical** | Storage RLS not in migrations | `016_storage_client_documents_policies.sql` | **Added — apply to DB** |
| SEC-03 | **Critical** | `CRON_SECRET` unset on production | Set in Vercel + redeploy | **Ops** |
| SEC-04 | **High** | `tax_returns.internal_notes` readable via direct API | Move notes to staff-only table or column-level grant strategy | **Open** |
| SEC-05 | **High** | 7-month retention vs tax record retention | `PORTAL_RETENTION_ENABLED` default off; legal sign-off before `true` | **Mitigated in repo** |
| SEC-06 | **High** | Service role + cron secrets in staff “reveal env” UI | Removed from reveal list; admin-only for Resend key | **Fixed in repo** |
| SEC-07 | **High** | Upload `filePath` not bound to user | Server validates `{userId}/` prefix | **Fixed in repo** |
| SEC-08 | **High** | Agent HTTP mode without secret | Require `AGENT_WEBHOOK_SECRET` on Railway; do not expose port publicly | **Ops** |

### High / medium (timeboxed post-launch or before scale)

| ID | Severity | Issue | Recommendation |
|----|----------|-------|----------------|
| SEC-09 | Medium | In-memory rate limits on public APIs | Upstash Redis when traffic grows |
| SEC-10 | Medium | No CSP | Add phased CSP in `next.config.ts` |
| SEC-11 | Medium | Admin pages use `createAdminClient()` | Acceptable behind staff gate; prefer session+RLS where possible |
| SEC-12 | Medium | Stripe webhook not verified server-side | Add signed webhook handler (not success-page only) |
| SEC-13 | Low | Client `audit_log` insert may fail RLS | Staff-only insert policy — use server-side audit for client views |
| SEC-14 | Low | Admin settings toggles non-functional | Label “Preview” or wire to DB |

### Compliance notes (tax / financial services)

| Topic | Status |
|-------|--------|
| Privacy / Terms pages | Exist but thin — legal review before broad marketing |
| Consent on upload | `consents` table + upload gate |
| PCI | Stripe Checkout — no raw card data in app |
| IRS Pub 4557 / record retention | **Define written retention policy**; do not enable auto-delete until aligned |
| GDPR/CCPA | Defer formal program; add DPA with Supabase when scaling |

### Code fixes included in this pass

- `web/lib/staff-access.ts` — profiles-only staff check  
- `web/app/(portal)/portal/upload/actions.ts` — path prefix validation  
- `web/app/(admin)/.../settings/actions.ts` — secret reveal lockdown  
- `web/app/api/cron/email-automation/route.ts` — fail closed in production without secret  
- `web/app/api/webhooks/calcom/route.ts` — fail closed in production without secret  
- `web/lib/scheduled-email-queue.ts` — retention gated by `PORTAL_RETENTION_ENABLED`  
- `web/supabase/migrations/016_storage_client_documents_policies.sql` — Storage RLS  

---

## 4. UI/UX polish backlog

### Fast wins (&lt; 1 day)

| # | Item | Where |
|---|------|--------|
| UX-01 | Point “Client Login” to `/login` not `/portal/dashboard` | `site-header.tsx`, contact page |
| UX-02 | Align footer labels with nav (“Get Started” vs “Tax Filing”) | `site-footer.tsx` |
| UX-03 | Human-readable return status on portal status page | `portal/status/page.tsx` |
| UX-04 | Dismiss onboarding banner permanently (cookie/localStorage) | `portal-onboarding-welcome.tsx` |
| UX-05 | Remove disabled “+ Manually add task” in queue empty state | `admin/queue/page.tsx` |
| UX-06 | Mark admin Settings toggles as preview / disable Save | `admin/settings/page.tsx` |
| UX-07 | Add `aria-label` on upload remove buttons | `upload-zone.tsx` |
| UX-08 | Email `info@ricksaccounting.com` consistent (footer done) | contact, auth layout |

### Medium effort (pre- or post-launch sprint)

| # | Item | Where |
|---|------|--------|
| UX-09 | Public Cal.com embed on Contact (not login-only) | `contact/page.tsx`, reuse portal schedule |
| UX-10 | Admin mobile nav (drawer like portal sidebar) | `admin-nav.tsx`, admin layout |
| UX-11 | Responsive admin tables (scroll + card stack) | `client-table.tsx`, documents, agents |
| UX-12 | Expand Privacy / Terms for tax/financial context | `privacy/page.tsx`, `terms/page.tsx` |
| UX-13 | Skip-to-content link | marketing/portal/admin layouts |
| UX-14 | Coordinate mobile sticky CTA + chat + consent z-index | homepage components |

---

## 5. Launch gate checklist

### Security & platform

- [ ] Apply `web/supabase/migrations/016_storage_client_documents_policies.sql` (and any pending 014–015) on production DB  
- [ ] Set `CRON_SECRET`, `CALCOM_WEBHOOK_SECRET`, `STAFF_CONSOLE_SEGMENT` on Vercel Production — redeploy  
- [ ] Confirm `PORTAL_RETENTION_ENABLED` is **unset** or `false` until legal approval  
- [ ] Enable Supabase leaked-password protection + email confirmation  
- [ ] MFA on all staff/admin Supabase users  
- [ ] Deploy latest `main` with SEC-01/06/07 code fixes  
- [ ] Railway/agent: `AGENT_WEBHOOK_SECRET` set; port not public without auth  
- [ ] Cross-tenant test: two client accounts cannot read each other’s storage or rows  

### Functional QA

- [ ] Marketing: Home → Get Started → plan → Stripe → signup → portal  
- [ ] Existing customer invite flow end-to-end  
- [ ] Portal: upload (consent + scan), messages, organizer, status, schedule  
- [ ] Staff: sign-in at private console URL, clients, documents, agents (3 buttons), invites  
- [ ] Resources page links open correctly  
- [ ] Footer contact/hours accurate  

### Legal / trust

- [ ] Privacy + Terms reviewed by client  
- [ ] Written data retention policy (align with any future `PORTAL_RETENTION_ENABLED`)  

---

## 6. Go / No-Go recommendation

### **Go with conditions**

**Safe to launch for:**

- Controlled existing-client onboarding (invites + staff-operated workflows)  
- Marketing site + resources + lead capture  
- Staff console with agents in stress-test / supervised mode  

**Conditions before marketing broadly or handling high-volume PII:**

1. Apply Storage migration + verify cross-tenant isolation (**SEC-02**).  
2. Set production secrets (`CRON_SECRET`, webhooks) and redeploy (**SEC-03**).  
3. Deploy staff-access and upload path fixes (**SEC-01, SEC-07**).  
4. Resolve or accept risk on `internal_notes` exposure (**SEC-04**) with a dated remediation plan.  
5. Legal sign-off on retention (**SEC-05**) before enabling `PORTAL_RETENTION_ENABLED=true`.  

**No-Go if:** Storage policies remain unverified, or staff console is reachable without confirmed `profiles.role` for all staff users.

---

## 7. Migration apply order (production)

Run in Supabase SQL Editor (or CLI linked to `web/`), in order:

1. `009_staff_role_lock.sql` (if not applied)  
2. `010`–`015` as needed  
3. **`016_storage_client_documents_policies.sql`**  
4. Verify unique index `clients_profile_id_unique_idx` exists  

---

## Related docs

- [SECURITY-CHECKLIST.md](./SECURITY-CHECKLIST.md)  
- [SECURITY.md](./SECURITY.md)  
- [OPERATIONS.md](./OPERATIONS.md)  
- [INTEGRATIONS-GUIDE.md](./INTEGRATIONS-GUIDE.md)
