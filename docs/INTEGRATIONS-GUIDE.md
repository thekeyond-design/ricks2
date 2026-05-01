# Vercel, Supabase, and GitHub — setup and what was verified

This guide matches **Cursor MCP connections** (where available) to **things you still do in each vendor’s UI**. Your repo path: `web/` for the Next.js app.

---

## What the agent verified via MCP (Supabase)

Using the **Supabase MCP** (`list_projects`, `list_tables`, `get_advisors` security):

| Item | Result |
|------|--------|
| **Project** | **`ricks-accounting`** — ref / project id: `xcxrqildtzkozcybpizy` (region `us-west-2`, healthy). |
| **Public tables** | `profiles`, `clients`, `tax_returns`, `documents`, … including **`lead_magnet_captures`**, **`scheduled_emails`**, **`precall_submissions`** — all show **`rls_enabled: true`**. |
| **Remote migration history** | `list_migrations` returned **empty** — either migrations were applied manually in SQL Editor or history is not linked to Supabase CLI migrations. **Not a problem** if schema matches `web/supabase/migrations/*.sql`. |

### Security advisor (Supabase dashboard → Advisors, or MCP `get_advisors`)

| Level | Finding | What to do |
|-------|-----------|------------|
| INFO | `scheduled_emails` has RLS but **no policies** | **Expected** for a service-role–only queue: anon/authenticated should not select. Optional: add a **deny-all** policy doc comment in SQL for clarity. |
| WARN | `set_updated_at` mutable `search_path` | Low priority: set `search_path` on that function in a future migration (Supabase linter doc in advisor link). |
| WARN | **`handle_new_user`**, **`rls_auto_enable`** callable via PostgREST as SECURITY DEFINER | **Review with your DB owner.** If these should not be public RPCs, **revoke EXECUTE** from `anon` / `authenticated` and keep only `service_role` or trigger-internal use. Do **not** change blindly if triggers depend on them. |
| WARN | **Leaked password protection** disabled in Auth | Turn on in **Supabase → Authentication → Providers → Email** (or Auth settings): **HaveIBeenPwned** / leaked password protection per [Supabase password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). |

The agent **cannot** toggle Supabase Auth MFA, password min length, or SMTP from MCP alone — those are **Dashboard** settings.

---

## Supabase — checklist (you in dashboard + env in Vercel)

1. **Authentication**  
   - Enable **MFA** for staff accounts (TOTP).  
   - Increase **password requirements** if defaults are too weak.  
   - Enable **leaked password protection** (see above).  
   - Confirm **email confirmations** for signups.

2. **API keys**  
   - **Project URL + anon key** → `NEXT_PUBLIC_*` in Vercel.  
   - **Service role** → `SUPABASE_SERVICE_ROLE_KEY` in Vercel **server only** (never client).

3. **SQL**  
   - If anything is missing vs repo, re-run or diff `web/supabase/migrations/` in SQL Editor (or adopt Supabase CLI `db push` and link migration history).

4. **MCP in Cursor**  
   - **Cursor Settings → MCP** — ensure **Supabase** is connected so future agents can run `list_tables`, `execute_sql` (with care), `get_advisors`, etc.

---

## Vercel — MCP status and what you do manually

### MCP status

- **`list_teams`** returned **no teams** from this environment. The Vercel MCP tools often need a **`teamId`** (starts with `team_`) for `list_projects` / `get_project`.  
- There is **no** `.vercel/project.json` in this repo yet — linking the folder makes MCP + CLI easier.

### Link the project (CLI, from `web/`)

```bash
cd web
npx vercel link
```

Choose the right team / scope. That creates `.vercel/project.json` with `projectId` and `orgId` (team id).

### Vercel dashboard checklist

1. **Git integration**  
   - **Project → Settings → Git** — connect **`thekeyond-design/ricks2`** (or your fork), production branch `main`, **Root Directory** = `web` if the monorepo root is not the app root.

2. **Environment variables**  
   - Copy from `web/.env.local.example` into **Production** (and Preview if needed): Supabase, Stripe, `NEXT_PUBLIC_SITE_URL`, Resend, `CRON_SECRET`, optional Cal/GA/Meta, etc.  
   - After adding **`CRON_SECRET`**, redeploy so **Cron** can authorize `GET /api/cron/email-automation`.

3. **Cron**  
   - Confirm **Crons** tab shows the job from `web/vercel.json` (daily on Hobby).

4. **Domains**  
   - Add production domain; HTTPS is automatic.

5. **MCP**  
   - **Cursor Settings → MCP → Vercel** — sign in so agents can use `list_projects` / `get_deployment` once `teamId` is known (from `.vercel/project.json` or Vercel team URL).

---

## GitHub — no GitHub MCP in this Cursor project

This workspace’s MCP set includes **GitLab**, not GitHub, so the agent **cannot** change branch rules or Dependabot via API from here. Do the following in **github.com → your repo → Settings**.

### Branch protection (`main`)

1. **Settings → Rules → Rulesets** (or **Branches → Branch protection**).  
2. Protect **`main`**:  
   - Require a pull request before merging.  
   - Require approvals (e.g. 1).  
   - **Do not** allow force push.  
   - Optional: require status checks (CI) when you add a workflow.

### Dependabot

1. **Settings → Code security and analysis**  
   - Enable **Dependabot alerts** and **Dependabot security updates**.  
2. Add **`.github/dependabot.yml`** (optional) for version updates on `npm` in `/web` — example:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: "/web"
    schedule:
      interval: weekly
    open-pull-requests-limit: 5
```

### Secrets

- **Do not** put Supabase service role or Stripe secret in GitHub unless you use **Actions** that need them — prefer **Vercel** for runtime secrets.  
- If you add CI: use **GitHub Encrypted secrets** and minimal scopes.

### Link to Vercel

- In **Vercel project → Git**, import the same GitHub repo so pushes deploy automatically.

---

## One-page “am I connected?” matrix

| System | MCP in Cursor | You still must |
|--------|---------------|----------------|
| **Supabase** | Yes — projects, tables, advisors | MFA, password policy, leaked passwords, SMTP, Storage policies |
| **Vercel** | Yes — may need team + `vercel link` | Git link, env vars, domain, cron secret, root dir `web` |
| **GitHub** | **No MCP here** | Branch rules, Dependabot, repo link to Vercel |

---

## After you link Vercel locally

Commit **`.vercel/project.json`** only if your team is comfortable exposing **project** and **org** ids in git (common practice). If not, add `.vercel/` to `.gitignore` and keep it local.

If you add `.vercel/project.json` to the repo, tell the agent — Vercel MCP can use **`orgId` as `teamId`** for `list_projects` and related tools.
