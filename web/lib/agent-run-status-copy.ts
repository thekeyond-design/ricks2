import type { AgentRunStatus } from "@/types/database"

export type AgentStatusCopy = {
  label: string
  meaning: string
  nextStep: string
  /** Staff-only nuance (optional extra line) */
  staffNote?: string
}

export const ADMIN_AGENT_RUN_STATUS: Record<AgentRunStatus, AgentStatusCopy> = {
  draft: {
    label: "Draft",
    meaning: "Run record created but not queued yet.",
    nextStep: "Queue or discard if this was created by mistake.",
  },
  queued: {
    label: "Queued",
    meaning: "Waiting for the co-pilot worker to pick this up.",
    nextStep: "No action needed unless it stays queued for a long time.",
  },
  running: {
    label: "Running",
    meaning: "The co-pilot is processing this file now.",
    nextStep: "Wait for completed status before reviewing output.",
  },
  paused: {
    label: "Paused",
    meaning: "Automatic progress stopped because intake quality needs staff review.",
    nextStep: "Fix intake issues, then re-queue or run again.",
    staffNote: "Client is not notified while paused.",
  },
  blocked: {
    label: "Blocked",
    meaning: "High-risk or fraud gate triggered a hard stop.",
    nextStep: "Review internal flags only — do not publish to client.",
    staffNote: "Never share blocked-run details with the client.",
  },
  completed: {
    label: "Completed (internal draft)",
    meaning: "Output is ready for staff review. Nothing is visible to the client yet.",
    nextStep: "Review draft message, then Approve to publish or Reject to discard.",
    staffNote: "Approve = publish to client. Reject = internal discard.",
  },
  failed: {
    label: "Failed",
    meaning: "The run hit a technical or schema error.",
    nextStep: "Read error message and re-queue after fixing context.",
  },
  approved: {
    label: "Approved",
    meaning: "Staff approved this output. The client-safe message was sent to the portal.",
    nextStep: "Client can see this in messages and Latest update. No further action unless you send more.",
  },
  rejected: {
    label: "Rejected",
    meaning: "Staff discarded this output. It was not sent to the client.",
    nextStep: "Optionally re-run from intake if you still need a draft.",
    staffNote: "Client never sees rejected runs.",
  },
}

/** Plain-language return status for client portal (tax return pipeline). */
export const CLIENT_RETURN_STATUS: Record<
  string,
  { label: string; hint: string }
> = {
  received: {
    label: "Received",
    hint: "We have your files. Upload anything still missing so review can start.",
  },
  missing_items: {
    label: "Missing items",
    hint: "We need a few more documents or answers before we can continue.",
  },
  in_review: {
    label: "In review",
    hint: "Your preparer is actively working through your return.",
  },
  ready_to_sign: {
    label: "Ready to sign",
    hint: "Your return is ready for your signature.",
  },
  filed: {
    label: "Filed",
    hint: "Your return has been submitted to the taxing authorities.",
  },
  complete: {
    label: "Complete",
    hint: "Everything is finished for this tax year.",
  },
}
