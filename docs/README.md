# Rick Accounting — project docs

Internal reference for **security**, **deployment**, and **how the app is wired**. The Next.js app lives under `web/`.

| Doc | Purpose |
|-----|---------|
| [SECURITY.md](./SECURITY.md) | Secrets, auth boundaries, what must stay server-only, consent and third-party tags. |
| [SECURITY-CHECKLIST.md](./SECURITY-CHECKLIST.md) | Full audit matrix vs this repo: **Done / Partial / Needs setup / Defer** (MFA, RLS, PCI, agents, monitoring). |
| [OPERATIONS.md](./OPERATIONS.md) | Supabase migrations, Vercel/cron, env checklist, email and webhook surfaces. |
| [INTEGRATIONS-GUIDE.md](./INTEGRATIONS-GUIDE.md) | **Vercel + Supabase + GitHub**: MCP what was verified, dashboard checklists, branch protection, Dependabot sample. |
| [LAUNCH-READINESS.md](./LAUNCH-READINESS.md) | **Pre-launch audit**: security/compliance register, UI/UX backlog, live Supabase/Vercel checks, go/no-go gate. |

**Environment template:** copy `web/.env.local.example` to `web/.env.local` (never commit `.env.local`).

**Live deploy sweep (non-secret flags):** staff can open `/admin/settings` in production for a read-only checklist of configured env groups.
