# Ricks Agent — n8n Workflows

All workflows are deployed to: https://n8n-production-9fe0.up.railway.app

---

## Active Workflows

| Workflow | ID | Webhook Path | Status |
|---|---|---|---|
| Ricks - Bookkeeping Run Completed | `ls7sy06P1lWQjAMD` | `/webhook/bookkeeping-run-completed` | **Active** |
| Ricks - Tax Run Completed | `iIvqWlnQSiH6Ngou` | `/webhook/tax-run-completed` | **Active** |
| Ricks - Tax Advisory Run Completed | _(create)_ | `/webhook/tax-advisory-run-completed` | **Pending** |
| Ricks - Fraud Alert | `RRYF5iVmT4aG6prW` | `/webhook/fraud-alert` | **Active** |

---

## What Each Workflow Does

### Bookkeeping Run Completed
Triggered when the worker fires `POST /webhook/bookkeeping-run-completed` after any run.

**Handles three statuses:**
- `completed` — green email to staff with export artifact count and download link reminder
- `paused` — amber email listing input quality issues requiring review before re-queuing
- `failed` — red email with error message

### Tax Run Completed
Same as above but for the Tax Agent. Also highlights:
- Drake prep packet, deduction matrix, and audit binder export availability when run completes
- Paused state includes explanation that staff must fix input before re-queuing

### Tax Advisory Run Completed
Same pattern as bookkeeping/tax workflows, but routed from `/webhook/tax-advisory-run-completed`.
Suggested email content:
- Advisory category, confidence score, top opportunities, and top risks
- Missing records checklist requiring follow-up
- Human-review reminder before any client-facing delivery

### Fraud Alert
Triggered by `POST /webhook/fraud-alert` — HARD STOP path only.

**Email content includes:**
- Run ID and Client ID
- Fraud signal codes (e.g. `all_amounts_identical`, `future_dates_detected`)
- Plain-English reason for each signal
- Summary of what was automatically done (run blocked, client_flags written, no LLM accessed)
- Required next steps for staff

---

## Required: One-Time Setup

### Add Your Resend API Key

Each workflow has a **"Send via Resend"** (or "Send Fraud Alert Email") node.
That node currently has a placeholder: `Bearer REPLACE_WITH_RESEND_API_KEY`

**To fix:**
1. Go to your n8n instance
2. Open each workflow that sends email (bookkeeping, tax, advisory, fraud)
3. Click the HTTP Request send node
4. Under **Headers**, find the `Authorization` header
5. Replace `REPLACE_WITH_RESEND_API_KEY` with your actual Resend API key (format: `re_xxxxxxxxxxxx`)
6. Save the workflow

Your Resend API key is in `web/.env.local` as `RESEND_API_KEY`.

### Update Staff Email Address

Each workflow sends to `staff@ricksaccounting.com` — update this placeholder to the real staff email once confirmed.

**To update:**
1. Open the workflow in n8n
2. Open the Code node ("Format Email" or "Format Fraud Alert")
3. Find the line: `to: ['staff@ricksaccounting.com']`
4. Replace with the actual email
5. Save

### Update From Address

The sender is `noreply@ricksaccounting.com` — this must match a verified Resend domain.
Update in the same Code node: `from: 'Ricks Agent <noreply@ricksaccounting.com>'`

---

## Webhook Payload Reference

### Bookkeeping / Tax / Advisory runs
```json
{
  "runId": "uuid",
  "clientId": "uuid",
  "agentKind": "bookkeeping | tax | advisory",
  "status": "completed | paused | failed | blocked",
  "exportArtifactIds": ["uuid", "uuid"],
  "reviewerFlags": ["Input quality issue: ..."],
  "errorMessage": "Only present on failed status"
}
```

### Fraud Alert
```json
{
  "runId": "uuid",
  "clientId": "uuid",
  "agentKind": "bookkeeping | tax | advisory",
  "result": {
    "decision": "fraud",
    "signals": ["all_amounts_identical", "future_dates_detected"],
    "reasons": ["All 14 amounts identical ($500.00) — fabrication pattern", "..."],
    "checked_at": "2026-05-06T19:00:00.000Z"
  },
  "alertEmail": "alerts@ricksaccounting.com",
  "detectedAt": "2026-05-06T19:00:00.000Z"
}
```

---

## Connections Required

| Connection | Type | Where Used |
|---|---|---|
| Resend API Key | HTTP Header `Authorization: Bearer re_xxx` | All send nodes |
| Staff email address | Hardcoded in Code node | Bookkeeping + Tax + Advisory workflows |
| Firm alert email | Passed in payload from worker (`FRAUD_ALERT_EMAIL` env var) | Fraud Alert workflow |
