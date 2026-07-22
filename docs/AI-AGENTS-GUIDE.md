# Rick Accounting — AI Agents Guide (Plain English)

**Prepared for:** Rick Accounting And Tax Services Inc.
**Prepared by:** Seraph Digital
**Last updated:** July 22, 2026

This guide explains the three AI agents that live in the `Ricks-Agent/` folder of your project — what they do, how they're built, what "credits" means, and how you (or any future developer you hire) can rebuild, customize, or extend them. It assumes no coding background.

If you just need to **deploy** the agents (get them running on Railway), see [CLIENT-HANDOFF.md, section B8](./CLIENT-HANDOFF.md#b8-railway--ai-agents-optional) instead. This guide is about **understanding and changing** them.

---

## 1. What the AI agents actually are

Think of each agent as a very well-briefed junior staff member who:

1. Reads whatever data your team gives it (imported bank transactions, tax documents, client answers).
2. Follows a detailed **instruction sheet** (called a "system prompt" in the code — just a long text document telling it exactly what to do and not do).
3. Writes up its findings in a structured report.
4. **Never acts on its own.** A human staff member always reviews and approves before anything reaches a client or gets filed.

You have **three** of these staff members:

| Agent | Folder | What it does |
|---|---|---|
| **Bookkeeping Agent** | `src/agents/bookkeeping/` | Reads imported bank/CSV transactions, sorts them into categories (Payroll, Software, Meals, etc.), flags anything it's unsure about, and produces a clean ledger for review. |
| **Tax Agent** | `src/agents/tax/` | Reads tax documents and organizer answers, scores potential deductions for how defensible they are, and builds a Drake-ready prep packet for your preparers to manually enter. |
| **Tax Advisory Agent** | `src/agents/tax-advisory/` | Reads a client's situation (business owner, real estate, IRS notice, etc.) and drafts advisory talking points and risk flags for your advisors to review before a client conversation. |

None of them connect directly to QuickBooks, Drake, or any bank. They only work from data your staff already uploaded into the portal. That's intentional — it keeps the system simple, auditable, and safe.

---

## 2. The instruction sheets ("system prompts") — where the agent's "personality" lives

Each agent's behavior comes almost entirely from one plain-text file. These are the files you (or a developer) would edit to change how an agent behaves — its categories, its tone, what it's allowed and not allowed to do:

| Agent | Instruction file |
|---|---|
| Bookkeeping | `src/agent/system-prompt-bookkeeping.ts` |
| Tax | `src/agent/system-prompt-tax.ts` |
| Tax Advisory | `src/agent/system-prompt-tax-advisory.ts` |

Open any of these in a text editor and you'll see it's just structured English — sections like "What You Must Do," "What You Must NOT Do," and "Output Format." There's no special programming syntax to learn inside the instructions themselves; it's the same kind of document you'd hand a new hire.

**Examples of changes you could request from a developer without touching anything else:**

- *"Add a new expense category called 'Continuing Education.'"* → one line added to the bookkeeping prompt's category list.
- *"Lower the confidence threshold for auto-flagging from 0.75 to 0.80."* → a couple of numbers changed in the prompt text.
- *"Make the client-facing summary language warmer."* → edit the "Tone" section at the bottom of the file.

These are low-risk, low-cost changes — usually a five-minute edit, not a rebuild.

**What you should never ask to change without a compliance conversation first:** anything under "Compliance Boundary" or "Guardrails" in these files (e.g. "never mark a deduction Supported without evidence," "never auto-finalize a tax position"). Those exist to keep the firm out of liability trouble — they're not stylistic choices.

---

## 3. How a run actually flows (so you know what each piece is for)

```
Staff imports a CSV or documents in the client portal
        ↓
A row is added to the "agent_runs" queue in the database (status: queued)
        ↓
The Railway worker (running 24/7) notices the queued row
        ↓
It hands the data + the relevant instruction sheet to the AI model (OpenAI or Anthropic)
        ↓
The AI writes back a structured report (JSON)
        ↓
The code double-checks the report matches the expected shape (this is the "schema validation" step —
it catches the AI inventing a field or leaving one out, and fails safely instead of guessing)
        ↓
Results are saved + export files are generated (ledger CSV, Drake packet, etc.)
        ↓
Staff reviews in the console and clicks Approve
        ↓
Only THEN does anything become visible to the client
```

Relevant folders if you ever want to see each step in code:

| Folder | Step |
|---|---|
| `src/worker/` | The always-on polling loop that finds queued runs |
| `src/agent/orchestrator.ts` | Decides which of the 3 agents handles a run |
| `src/agent/llm-client.ts` | The part that actually calls OpenAI or Anthropic |
| `src/schemas/` | The "expected shape" rules used to validate AI output |
| `src/export/` | Turns validated output into downloadable CSV/Markdown files |
| `src/security/redact.ts` | Strips sensitive-looking data (SSNs, account numbers) before it's sent to the AI provider |
| `src/validation/` | Extra sanity checks (duplicate detection, suspicious-input gates) before a run is even allowed to proceed |

---

## 4. "Credits" — what they are and how billing actually works

This is the part that trips up most non-technical owners, so read this section carefully.

### There is no "Rick Accounting AI subscription." You pay OpenAI or Anthropic directly.

The agents call an outside AI company's servers every time they run — either **OpenAI** (ChatGPT's maker) or **Anthropic** (Claude's maker), depending on which one is configured. You need an account and a payment method with **whichever one you use**. There is no bundled cost in your Railway or Vercel bill for the AI thinking itself — only for hosting the worker.

### How the pricing works

- You are billed **per run**, based on how much text goes in and comes back out. This is called "tokens" — roughly, 1 token ≈ ¾ of a word.
- A typical bookkeeping run (a few dozen transactions) or tax run costs **a few cents to a few tens of cents**, depending on how much data is in the run and which model is selected.
- There is no fixed monthly fee just for having the agents deployed — you only pay when a run actually executes. An idle worker (no queued runs) costs $0 in AI fees.
- "Credits" is just shorthand people use for **prepaid balance** on these platforms. Practically:
  - **OpenAI:** you add a payment method and (usually) a spending balance under **platform.openai.com → Settings → Billing**. You can set a **monthly budget cap** there so it can never overspend.
  - **Anthropic:** same idea under **console.anthropic.com → Settings → Billing**. You can set spending limits there too.

### What happens if the balance runs out

The run simply fails with an API error (visible in Railway logs and the `agent_audit_events` table), and the client sees nothing — no partial or wrong data goes out. Staff would see the run stuck in a `failed` or `error` state in the console. **Fix:** add funds/increase the spending cap on whichever provider (OpenAI or Anthropic) is configured, then re-queue the run.

### Recommended setup for a small firm

1. Set a **monthly spending limit** on the OpenAI or Anthropic billing page (start around $20–$50; raise later if volume grows — you can always watch actual usage on the same dashboard before committing to more).
2. Check the usage dashboard monthly the first few months to get a feel for real cost per client.
3. Keep whichever provider's API key **only** in Railway's environment variables — never in the code, never emailed, never in a spreadsheet.

### Switching between OpenAI and Anthropic

The code already supports both — it's a single setting, not a rebuild:

| Variable (set in Railway) | Value |
|---|---|
| `AI_PROVIDER` | `openai` or `anthropic` |
| `OPENAI_API_KEY` | required if using OpenAI |
| `ANTHROPIC_API_KEY` | required if using Anthropic |
| `OPENAI_MODEL` | which OpenAI model (default `gpt-4o`) |
| `ANTHROPIC_MODEL` | which Anthropic model, if used |

Ask a developer to flip `AI_PROVIDER` and add the matching key if you ever want to switch providers or compare cost/quality. No code changes needed.

---

## 5. Rebuilding the agents from scratch — step by step

If you're starting fresh (new Railway project, new hosting, or want to fully understand the pieces before hiring a developer), here's the complete list of what "remaking the agent" actually involves. This mirrors what already exists in your `Ricks-Agent/` folder — you're not inventing anything new, just recreating the same pieces.

### Step 1 — Get an AI provider account and key
1. Create an account at [platform.openai.com](https://platform.openai.com) (or [console.anthropic.com](https://console.anthropic.com) for Anthropic).
2. Add a payment method and set a monthly spending limit (see Section 4).
3. Generate an API key. **Copy it somewhere safe once** — providers only show it to you one time.

### Step 2 — Confirm the Supabase side is ready
The agents read/write to the same Supabase database as your website. You need:
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API).
- The database tables `agent_runs`, `agent_audit_events`, `normalized_transactions`, `export_artifacts`, `classification_results` already exist from the migrations in `web/supabase/migrations/` — you don't need to recreate these unless you're setting up an entirely new Supabase project (see [CLIENT-HANDOFF.md B3.6](./CLIENT-HANDOFF.md#b36-database-migrations-verify-do-not-blindly-re-run) for that scenario).

### Step 3 — Deploy the worker
1. In Railway, create a new project → **Deploy from GitHub repo** → point it at the `Ricks-Agent/` folder (Railway calls this the "root directory" or "service path").
2. Add the environment variables below under that Railway service's **Variables** tab.

| Variable | Required? | What it is |
|---|---|---|
| `SUPABASE_URL` | Yes | Same value as the website's `NEXT_PUBLIC_SUPABASE_URL` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase's secret server key — never shared publicly |
| `AI_PROVIDER` | No (defaults to `openai`) | `openai` or `anthropic` |
| `OPENAI_API_KEY` | If using OpenAI | From Step 1 |
| `ANTHROPIC_API_KEY` | If using Anthropic | From Step 1 |
| `AGENT_MODE` | No (defaults to `worker`) | Leave as `worker` unless a developer tells you to change it |
| `FRAUD_ALERT_EMAIL` | Recommended | Where fraud-pattern alerts get sent |
| `N8N_API_URL` / `N8N_API_KEY` | Optional | Only if you want staff email notifications when a run finishes |

3. Railway will run `npm install` then `npm run build` then `node dist/index.js` automatically (this is already configured in `railway.json` and `nixpacks.toml` in the folder — you don't need to write this yourself).
4. Confirm in the Railway **Deployments** logs that you see something like `Worker started, polling every 5000ms` with no red error lines.

### Step 4 — Point the website at the worker (if not already connected)
The website and worker share the same Supabase database, so in most setups **no extra connection step is needed** — the worker polls the database directly. You only need `RICKS_AGENT_URL` and `AGENT_WEBHOOK_SECRET` in Vercel if you specifically switch the worker into HTTP push mode (`AGENT_MODE=http`), which is not the default and not necessary for normal use.

### Step 5 — Test it
1. In the staff console, open a client folder → **Agent Dock**.
2. Queue a bookkeeping run (with a test import batch) or a tax run.
3. Watch the status move `queued` → `running` → `completed` (refresh the page after ~10–30 seconds).
4. Open the run and confirm export files appear (ledger CSV, review flags, Drake packet, etc.).
5. Check your AI provider's usage dashboard — you should see one small charge corresponding to that test run.

### Step 6 — Only one worker at a time
Never run two Railway services pointed at the same Supabase project simultaneously — they'll both try to grab the same queued runs and cause duplicate processing. If you ever redeploy, make sure the old service is stopped before starting a new one.

---

## 6. Common questions

**Q: Can the agent take an action on its own — send an email, file something, change a client's data?**
No. Every agent only writes a *draft* report to the database. A staff member must click Approve in the console before a client ever sees anything, and returns are never filed automatically (see the Guardrails list in `Ricks-Agent/PRODUCTION_RUNBOOK.md`).

**Q: What if the AI gets something wrong?**
That's expected and designed for — anything below a 75% confidence score is automatically flagged for human review rather than accepted. Staff review is not optional; it's built into the workflow.

**Q: Do I need a developer for every change?**
For wording/category/tone changes to the instruction files (Section 2), a developer edit takes minutes and is low-risk. For anything touching the "Compliance Boundary" sections, database schema, or the worker/orchestrator code, you should keep a developer involved — those pieces are what keep the firm compliant and the data secure.

**Q: Where do I see how much the AI has cost me so far?**
Your OpenAI or Anthropic account's billing/usage dashboard is the source of truth — the app itself does not track spend. For a rough per-run signal, `agent_audit_events` in Supabase logs when each LLM call started and completed, but not its dollar cost.

**Q: What if I want a fourth agent (e.g., payroll)?**
That's a genuine build, not a config change — a new folder under `src/agents/`, a new instruction file, a new database table for its queue, and console UI to trigger it. Treat it as a small project, not a five-minute request.

---

## Appendix — Full file map of `Ricks-Agent/`

| Path | Purpose |
|---|---|
| `src/agent/orchestrator.ts` | Routes a queued run to the right agent |
| `src/agent/llm-client.ts` | Talks to OpenAI/Anthropic |
| `src/agent/system-prompt-bookkeeping.ts` | Bookkeeping Agent's instructions |
| `src/agent/system-prompt-tax.ts` | Tax Agent's instructions |
| `src/agent/system-prompt-tax-advisory.ts` | Tax Advisory Agent's instructions |
| `src/agent/audit-logger.ts` | Writes immutable audit trail entries |
| `src/agent/tools/registry.ts` | Documents which internal "tools" each agent can use |
| `src/agents/bookkeeping/run.ts` | Full bookkeeping run logic |
| `src/agents/tax/run.ts` | Full tax run logic |
| `src/agents/tax-advisory/run.ts` | Full advisory run logic |
| `src/agents/*/uat-scenarios.ts` | Test scenarios used to sanity-check agent behavior |
| `src/worker/` | The always-on loop that finds and processes queued runs |
| `src/config/env.ts` | Defines every environment variable the worker reads, with defaults |
| `src/export/` | Builds the downloadable CSV/Markdown export files |
| `src/schemas/` | Validation rules the AI's output must match |
| `src/security/redact.ts` | Removes sensitive data before sending to the AI |
| `src/validation/` | Extra checks (duplicates, suspicious input) before a run proceeds |
| `PRODUCTION_RUNBOOK.md` | Developer-facing operations reference (guardrails, incident response) |

---

*This guide is a companion to [CLIENT-HANDOFF.md](./CLIENT-HANDOFF.md). Keep both in the repo under `docs/` so any future developer or staff member can get oriented from one place.*
