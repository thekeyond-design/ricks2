# Site Agent Handoff — Client Flow Cleanup

## Why this handoff exists

Internal users can navigate the current admin + portal flow, but non-technical clients will not easily understand:
- what each agent run status means,
- when a draft is still internal vs client-visible,
- where to find outputs/messages/documents in one place.

This document defines the UX cleanup scope for the site-focused agent.

---

## Current behavior (as-built)

### Agent run lifecycle

- `queued`: waiting for worker pickup
- `running`: processing now
- `paused`: input-quality gate blocked automatic progress (staff must fix/requeue)
- `blocked`: fraud/high-risk gate hard stop
- `completed`: output generated, still internal
- `approved`: staff approved and client-safe message was published
- `rejected`: staff rejected output (can re-run from intake)
- `failed`: runtime or schema error

### Draft vs published message behavior

- `draft_client_message` is generated in `output_payload` for completed runs.
- Client does **not** see this by default.
- On Approve, server action writes:
  - `messages` row to client thread
  - `output_payload.published_client_message`
  - run status changes to `approved`

### Where to inspect raw output

- Admin client folder run card now includes:
  - Draft client message block
  - Published message block (if approved)
  - link: `Open full run output`
- Full JSON is visible in:
  - `/console/{segment}/admin/clients/{clientId}/runs/{runId}`

---

## UX cleanup goals (site agent)

### 1) Make status meaning obvious

Implement a plain-language status legend in both:
- admin client folder run rail
- client portal status page

Include "what this means" + "what happens next" copy per status.

### 2) Create a unified "Latest update" card in client portal

Client portal should show one clear card with:
- latest approved agent update summary
- timestamp
- CTA to messages thread
- CTA to upload missing items (if paused/missing_items context exists)

Do not expose raw internal JSON or internal risk notes.

### 3) Add a single "Client-ready report" surface

When an agent run is approved:
- surface latest approved report artifact(s) in portal dashboard/status
- keep wording client-safe and non-technical
- include "Drafts are internal until advisor approval" footer text

### 4) Clarify action separation

Admin:
- `Approve` = publish to client
- `Reject` = internal discard + optional reason

Client:
- sees only approved updates, required actions, and secure messages
- does not see rejected/internal/fraud details

### 5) Improve discoverability

Add persistent top-level CTA group in portal:
- `View latest update`
- `Upload requested documents`
- `Message your advisor`
- `Schedule review call`

---

## Required implementation constraints

- Preserve current security model:
  - service-role stays server-only
  - no sensitive payloads in email
  - no client access to internal-only audit details
- Keep human-in-the-loop:
  - no auto-publish from `completed` to client
- Keep existing status values (no DB enum change required for this UX pass).

---

## Suggested file targets

- `web/app/(portal)/portal/status/page.tsx`
- `web/app/(portal)/portal/dashboard/page.tsx`
- `web/app/(portal)/portal/messages/page.tsx`
- `web/app/(admin)/console/[staffSegment]/admin/clients/[clientId]/page.tsx`
- `web/components/portal/*` (new reusable status/update cards)
- optional: `web/lib/*` helper for status copy map

---

## Acceptance criteria

1. A non-technical client can answer in under 10 seconds:
   - "What is happening now?"
   - "What do I need to do next?"
   - "Where do I click?"
2. Admin can see draft vs published message state without opening raw JSON.
3. Client only sees approved outputs/messages.
4. Every status badge has plain-language helper text.
5. No regressions to existing queue/approve/reject behavior.

---

## Quick QA checklist

- Queue one run per kind (`bookkeeping`, `tax`, `advisory`)
- Verify run passes through `completed` and appears as internal draft only
- Approve each run and verify:
  - client message appears in portal thread
  - approved update appears in portal status/dashboard
- Verify paused and blocked runs do not leak internal details to client
- Verify mobile layout for update cards + CTAs
