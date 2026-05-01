# Tax & Bookkeeping Platform — Security Checklist

**Last updated:** April 2026  
**Scope:** Client funnel, admin dashboard, client portal, AI agents (as implemented in this repo)  
**Companion:** [SECURITY.md](./SECURITY.md) (secrets and server surfaces), [OPERATIONS.md](./OPERATIONS.md) (deploy).

Legend:

| Tag | Meaning |
|-----|---------|
| **Done** | Implemented in this codebase or inherited from the stack (e.g. Vercel TLS). |
| **Partial** | Some coverage; needs hardening, scale, or policy to finish. |
| **Needs setup** | Requires Supabase / Vercel / GitHub / org process — not only code. |
| **Defer** | High effort, legal, or third-party program; plan explicitly before building. |

---

## 1. Authentication & authorization

### 1.1 User authentication

| Item | Status | Notes |
|------|--------|--------|
| MFA for admins | **Needs setup** | Enable in **Supabase Dashboard → Authentication → MFA** for staff/admin identities. App does not enforce TOTP in UI yet. |
| MFA for clients | **Needs setup** | Optional MFA same as above; product decision. |
| MFA device trust 30d | **Defer** | Supabase session length + refresh; custom “trust device” needs design. |
| MFA backup codes | **Needs setup** | Supabase feature / policy. |
| Password policy 12/16 chars | **Partial** | Client passwords: Supabase default project policy — **raise min length and complexity in Supabase Auth settings**. Admin stricter policy: same unless separate IdP. |
| Password history / rotation | **Defer** | Not in Supabase defaults; enterprise IdP or custom edge function. |
| Breach check (HIBP) on signup | **Defer** | Add server hook or edge function calling k-anonymity API; rate limit and legal text. |
| Session timeout 30m / 8h / admin 5m | **Partial** | Sessions are **Supabase JWT + cookies** (httpOnly via SSR). Tune **JWT expiry** and refresh in Supabase; shorter admin sessions need **separate admin app or custom claims** for strict 5m. |
| Absolute session max 24h | **Needs setup** | Supabase session / refresh configuration. |
| Force logout on password change | **Partial** | Supabase revokes refresh tokens on password change for that user; verify in project settings. |
| Concurrent session limit | **Defer** | Custom tracking or enterprise feature. |
| Secure cookies SameSite | **Partial** | `@supabase/ssr` sets cookies; **Supabase project** cookie settings. Prefer **Lax** for OAuth flows; **Strict** can break some redirects — test before forcing Strict everywhere. |
| Reset tokens 1h, one-time | **Needs setup** | Supabase reset defaults; confirm in dashboard. |
| Confirm email before reset / log attempts | **Partial** | Supabase handles reset flow; **audit logging** of attempts → **Defer** (needs `audit_log` + ingestion or external SIEM). |

### 1.2 OAuth & third-party auth

| Item | Status | Notes |
|------|--------|--------|
| Social login | **N/A / optional** | If added: use Supabase providers only; validate state; never store access tokens in `localStorage`. |

### 1.3 Authorization & RBAC

| Item | Status | Notes |
|------|--------|--------|
| Granular roles | **Partial** | `profiles.role`: `client` \| `staff` \| `admin`. No separate “tax agent” vs “bookkeeping agent” yet — **product/DB design** to split. |
| Least privilege | **Partial** | Staff actions added incrementally (`updateReturnStatus` checks staff/admin). **Audit every new server action.** |
| Admin self-elevation | **Defer** | No peer-approval workflow in app. |
| Permission on every API | **Partial** | Public API routes use **rate limits + validation**; privileged routes use **secrets** (cron, Cal). **Add explicit auth** to any new `app/api/*` route. |
| RLS all tables | **Partial** | Migrations enable RLS on several tables; **legacy tables** — verify in Supabase for 100% coverage. |
| Client isolation | **Partial** | Portal queries scoped by `client_id` / `profile_id`; **enforce with RLS** on every sensitive table. |
| Cache keys per user | **Partial** | Minimal server cache; **document** if adding `unstable_cache` / Vercel KV. |
| Cross-tenant access audit | **Defer** | Needs structured audit pipeline + alerts. |

### 1.4 Admin account management

| Item | Status | Notes |
|------|--------|--------|
| Manual admin provisioning | **Needs setup** | Create admins in Supabase Auth + `profiles`; no self-serve admin signup. |
| Offboarding checklist | **Needs setup** | Runbook in Notion/docs; revoke Auth user, rotate keys they knew. |

---

## 2. Data protection & encryption

| Item | Status | Notes |
|------|--------|--------|
| TLS 1.2+ | **Done** | Vercel + Supabase terminate TLS for users and server-side SDK calls. |
| HSTS | **Done** | `Strict-Transport-Security` (2-year, `includeSubDomains`) in **`web/next.config.ts`** for production builds. **Preload** omitted until every subdomain is HTTPS-ready and you opt into the browser preload list. |
| App-level column encryption | **Defer** | Large change; Supabase at-rest encryption covers disk; **field-level** needs key management and rotation runbooks. |
| File storage RLS + signed URLs | **Needs setup** | **Supabase Storage** policies: client-only paths; short-lived signed URLs; virus scan → **Defer** (ClamAV pipeline or vendor). |
| Backups | **Done** | Supabase project backups (plan-dependent). **Restore drills** → org process (**Needs setup**). |
| PII in logs | **Partial** | Avoid logging bodies of intake/lead APIs; **lint / review** PRs. |
| Retention 7 years / deletion | **Defer** | Legal + DB job design; not automated here. |

---

## 3. API security

| Item | Status | Notes |
|------|--------|--------|
| API keys hashed in DB | **N/A** | No first-party API keys for clients in schema yet. |
| JWT short-lived | **Needs setup** | Supabase JWT expiry / refresh rotation. |
| Rate limiting | **Partial** | **In-memory** IP limits: `lead-magnet`, `intake-snapshot`, `consultation-prep` (`web/lib/*-rate-limit.ts`). **Does not scale across instances** → upgrade to **Redis / Upstash / Vercel firewall rules** under load. |
| Zod / strict validation | **Partial** | Used on several POST routes; **extend** to any new endpoint. |
| Payload size limits | **Partial** | Next default body size; **tune** for uploads if using server-parse of huge bodies. |
| CORS | **Done** | Same-origin app; APIs are first-party. |
| CSRF | **Partial** | SameSite cookies + same-site POSTs for same-origin forms; **explicit CSRF** if you add cross-site POST APIs. |
| OWASP | **Partial** | Access control improving; **SAST/DAST** → see §10. |

---

## 4. Third-party & dependencies

| Item | Status | Notes |
|------|--------|--------|
| Supabase RLS / backups | **Partial / Done** | Project-dependent; verify all tables. |
| Vercel env encryption | **Needs setup** | Store secrets in Vercel; never in repo. |
| Webhook HMAC | **Partial** | Cal: **Bearer secret**; Resend webhooks not wired. **Stripe webhooks** → add verify signature when used. |
| Dependabot / npm audit | **Needs setup** | **GitHub** Dependabot + weekly `npm audit` in CI. |
| Pin versions | **Done** | `package-lock.json` committed. |

---

## 5. Compliance & regulatory

| Item | Status | Notes |
|------|--------|--------|
| GDPR / CCPA / IRS Pub 1075 | **Defer** | Legal templates + DPA with Supabase + retention jobs; **privacy/terms** pages exist but are not full compliance packs. |
| PCI | **Partial** | **Stripe Checkout** — no raw card data in app; keep Stripe account PCI settings correct. |
| HIPAA | **N/A** unless scope | Would require BAA and architecture pass. |

---

## 6. Infrastructure

| Item | Status | Notes |
|------|--------|--------|
| DDoS / edge | **Done** | Vercel / Supabase edge network baseline. |
| DB IP allowlist | **Defer** | Supabase typically open to Vercel; IP restrict only if static egress available. |
| Secret rotation | **Needs setup** | Quarterly calendar; document in ops runbook. |

---

## 7. AI agents

| Item | Status | Notes |
|------|--------|--------|
| Agent RBAC / isolation | **Partial** | Review `web/app/(admin)/admin/clients/[clientId]/agent-actions.ts` and related; ensure queries always include `client_id` and staff role check. |
| Human-in-the-loop | **Needs setup** | Product rule: no auto-apply of agent output without staff approval. |
| Prompt injection | **Partial** | Sanitize inputs to agents; **red-team** prompts before expanding scope. |
| Agent rate limits | **Defer** | Add per-org quotas when usage grows. |

---

## 8. Monitoring & logging

| Item | Status | Notes |
|------|--------|--------|
| Structured app logs | **Defer** | No centralized JSON logging to Datadog/Sentry in repo yet. |
| Sentry / Vercel Analytics | **Needs setup** | Enable in Vercel + env DSN; **mask PII** in Sentry scrubbing rules. |
| Alerts on auth failures | **Defer** | Supabase logs + external SIEM or Log Drain. |

---

## 9–13. Incident response, testing, employees, documentation, regulatory

| Area | Status | Notes |
|------|--------|--------|
| IR plan / breach playbooks | **Needs setup** | Org-owned docs; link from `docs/README.md` when ready. |
| Pen test / bug bounty | **Defer** | External program; schedule annually for production. |
| Employee training | **Needs setup** | Not in repo. |
| Written policies (12.x) | **Partial** | `docs/SECURITY.md` + this checklist; expand with legal. |

---

## Implemented in code (this pass)

| Control | Where |
|---------|--------|
| Security headers (frame deny, nosniff, referrer, permissions-policy, DNS prefetch) | `web/next.config.ts` |
| **HSTS** (production builds only) | `web/next.config.ts` |
| Staff-only return status change | `web/app/(admin)/admin/dashboard/actions.ts` |
| Cron + webhook Bearer checks | `web/app/api/cron/...`, `web/app/api/webhooks/calcom/...` |
| Consent-gated marketing tags | `web/components/marketing/marketing-consent-gate.tsx` |

---

## Recommended next steps (priority order)

1. **Supabase:** MFA for staff; password policy; JWT/session review; RLS audit on all tables + Storage policies.  
2. **GitHub:** Branch protection on `main`, Dependabot, required reviews.  
3. **Observability:** Sentry + scrub rules; Vercel log drain for auth failures.  
4. **Rate limits:** Move hot paths from in-memory to Upstash Redis when traffic grows.  
5. **Legal / compliance:** Privacy + retention + DPAs as you take paying clients across jurisdictions.
