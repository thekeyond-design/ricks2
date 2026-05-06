# Ricks-Agent — Production Runbook

## System Overview
Two separate AI agents deployed in one Node.js worker process:
- **Bookkeeping Agent** — transaction normalization, classification, exception routing, clean ledger export.
- **Tax Agent** — tax intake, deduction optimization, Drake-ready packet generation, audit binder.

Both agents are triggered by queuing an `agent_runs` row with `status = "queued"`.

---

## Deployment

### Environment Variables (required)
| Variable | Required | Description |
| :--- | :--- | :--- |
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Service role key (server-side only) |
| `OPENAI_API_KEY` | If AI_PROVIDER=openai | OpenAI API key |
| `ANTHROPIC_API_KEY` | If AI_PROVIDER=anthropic | Anthropic API key |
| `AI_PROVIDER` | No (default: openai) | `openai` or `anthropic` |
| `OPENAI_MODEL` | No (default: gpt-4o) | Model name |
| `ANTHROPIC_MODEL` | No | Model name |
| `AI_MAX_TOKENS` | No (default: 4096) | Max output tokens per LLM call |
| `N8N_API_URL` | No | n8n base URL for post-run notifications |
| `N8N_API_KEY` | No | n8n auth key |
| `AGENT_MODE` | No (default: worker) | `worker` or `http` |
| `AGENT_WEBHOOK_TIMESTAMP_TOLERANCE_MS` | No (default: 300000) | Max age of `x-agent-timestamp` for HMAC verification (ms) |
| `WORKER_POLL_INTERVAL_MS` | No (default: 5000) | Poll interval in ms |
| `WORKER_BATCH_SIZE` | No (default: 3) | Runs processed per poll cycle |

### HTTP webhook security (`POST /v1/run`)
When `AGENT_WEBHOOK_SECRET` is set, callers must authenticate using **either**:
1. **HMAC (recommended):** Headers `x-agent-timestamp` (Unix ms) and `x-agent-signature` = `sha256=` + hex(`HMAC-SHA256(secret, \`${timestamp}.${rawBody}\`)`). Reject if timestamp skew exceeds `AGENT_WEBHOOK_TIMESTAMP_TOLERANCE_MS`.
2. **Legacy:** Header `x-agent-secret` equal to `AGENT_WEBHOOK_SECRET` (shared static token).

### Modes
- **Worker mode** (default): Polls `agent_runs` for `status = "queued"` and processes in batches. Start with `npm start`.
- **HTTP mode**: Exposes `POST /v1/run` for webhook-triggered processing. Set `AGENT_MODE=http`. Start with `npm start`.

---

## Agent Dispatch
The worker reads `agent_kind` from each `agent_runs` row and routes to the correct agent:
- `agent_kind = "bookkeeping"` → `src/agents/bookkeeping/run.ts`
- `agent_kind = "tax"` → `src/agents/tax/run.ts`

---

## Import Flow (No External API Required)
1. Staff drags and drops a CSV into the **Import Transactions** widget on the client page.
2. `createImportBatch` stores raw CSV + normalizes rows into `import_batches` + `normalized_transactions`.
3. Staff copies the returned **Batch ID** into the Agent Dock's "Import Batch ID" field.
4. Staff queues an agent run. The worker reads the batch and classifies all rows.

Supported source formats: Any CSV with recognizable Date/Description/Amount columns (QBO export, bank export, Excel save-as-CSV, custom format).

---

## Export Flow (No Drake API Required)
After each completed run, export artifacts are auto-generated and stored in `export_artifacts`:
- **Bookkeeping run** → `*_classified_ledger_*.csv` + `*_review_flags_*.md`
- **Tax run** → `*_drake_prep_packet_*.md` + `*_deduction_matrix_*.csv` + `*_audit_binder_index_*.md`

Staff downloads artifacts via the **Export Artifacts** panel on the client page (GET `/api/export-artifact/[id]`).

The Drake-ready Markdown packet contains a screen-by-screen checklist for manual data entry into Drake Tax. No Drake connector needed.

---

## Guardrails (Non-Negotiable)
- Agent runs cannot finalize tax positions — only status `"completed"` → staff approval → `"approved"`.
- Low-confidence classifications (< 0.75) are always flagged for review, never auto-accepted.
- Unsupported deductions are always marked `Attestation Needed`, `Missing`, or `Do Not Claim` — never `Supported`.
- All AI calls are logged via `agent_audit_events` (immutable).
- Client-facing messages are only sent after staff approval.

---

## Security
- Apply Supabase migration `005_security_layer.sql` for consent logging, document `file_hash` / `sensitivity_level`, audit event hash chain, and `security_incidents` (admin).
- LLM inputs are passed through DLP redaction (`src/security/redact.ts`) before model calls.
- Tax deductions include a five-factor **Deduction Defense Score** (0–10); low scores require senior review.
- **Malware scanning** for uploads is not automated in-app; use a commercial scanner or ClamAV in a future phase (pre-launch checklist).

- All Supabase access uses `SUPABASE_SERVICE_ROLE_KEY` — worker is server-only, never exposed to client.
- Export download endpoint (`/api/export-artifact/[id]`) requires staff/admin session and validates role before returning content.
- Import batch raw CSV stored in DB (not in browser local storage).
- No external API credentials (QBO, Drake) are ever hardcoded or required at runtime.

---

## UAT Checklist
Run the following scenarios (see `src/agents/bookkeeping/uat-scenarios.ts` and `src/agents/tax/uat-scenarios.ts`):

### Bookkeeping Agent
- [ ] Standard bank statement — all rows classified at high confidence
- [ ] Ambiguous mixed personal/business — flagged with client questions, not auto-classified
- [ ] Duplicate transactions — detected and flagged, not double-counted
- [ ] Incomplete data — missing description/date rows flagged, no invented values

### Tax Agent
- [ ] Individual W-2 — standard vs itemized comparison, credits checklist, Drake packet generated
- [ ] Schedule C gig worker — mileage/home office attestation, SE tax note
- [ ] S-Corp — reasonable comp flag, shareholder basis worksheet, wage/distribution analysis
- [ ] Rental property — repairs vs improvements flag, depreciation setup, passive activity note
- [ ] Unsupported deduction — NOT marked Supported; attestation request generated
- [ ] Poor quality document — low confidence reported; no invented field values

---

## Incident Response
| Symptom | Likely Cause | Action |
| :--- | :--- | :--- |
| Run stuck in `running` | Worker crash mid-run | Check worker logs; manually set status to `failed`; re-queue |
| LLM parse error in `error_message` | Schema validation failed | Check `agent_audit_events` for `*_parse_error` event; review raw LLM output |
| Import batch created, no transactions | CSV columns unrecognized | Verify Date/Description/Amount column headers; use mapping aliases |
| Export artifact download returns 403 | Caller is not staff/admin | Verify user role in `profiles` table |
| n8n webhook 404 | Wrong webhook path configured | Check `N8N_API_URL` and n8n webhook node URL |

---

## Rollback
1. Set suspect `agent_runs` rows to `status = "failed"` manually via Supabase dashboard.
2. Delete associated `export_artifacts` if they contain incorrect data.
3. Re-queue the run after fixing the root cause.
4. No external system state is written during a run — rollback is safe at any point.

---

## Manual Drake Handoff (Export Pack Usage)
1. Download `*_drake_prep_packet_*.md` from the Export Artifacts panel.
2. Open in any Markdown viewer or copy into your Drake prep notes.
3. Follow the screen-by-screen checklist to enter data into Drake Tax.
4. Use `*_deduction_matrix_*.csv` as a workpaper reference during Drake entry.
5. Download `*_audit_binder_index_*.md` to verify all source documents are on file before filing.
