import { isResendOutboundConfigured } from "@/lib/email-outbound"
import { sendTransactionalEmail } from "@/lib/resend-mail"
import { staffAdminPage } from "@/lib/staff-console-path"

export type AccessRequestNotifyPayload = {
  requestId: string
  email: string
  fullName: string | null
  clientNote: string | null
}

function siteBaseUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://ricksaccounting.com"
}

/** Comma- or semicolon-separated office inboxes for portal access alerts. */
export function getStaffNotifyEmails(): string[] {
  const raw = process.env.STAFF_NOTIFY_EMAILS?.trim()
  if (!raw) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(/[,;]/)) {
    const e = part.trim().toLowerCase()
    if (!e.includes("@") || seen.has(e)) continue
    seen.add(e)
    out.push(e)
  }
  return out
}

function staffQueueUrl() {
  try {
    return `${siteBaseUrl()}${staffAdminPage("/access-invites")}`
  } catch {
    return `${siteBaseUrl()}/login`
  }
}

async function sendToMany(
  recipients: string[],
  input: Omit<Parameters<typeof sendTransactionalEmail>[0], "to"> & { idempotencyKey: string }
) {
  if (!isResendOutboundConfigured() || recipients.length === 0) return
  await Promise.all(
    recipients.map((to, i) =>
      sendTransactionalEmail({
        ...input,
        to,
        idempotencyKey: `${input.idempotencyKey}-${i}`,
      })
    )
  )
}

/** Alert office staff that a new existing-client access request was submitted. */
export async function notifyStaffOfNewAccessRequest(payload: AccessRequestNotifyPayload) {
  const staffEmails = getStaffNotifyEmails()
  if (staffEmails.length === 0) {
    console.warn(
      "[access-request] STAFF_NOTIFY_EMAILS is not set — staff will not receive email alerts for new portal access requests."
    )
    return
  }

  const queueUrl = staffQueueUrl()
  const nameLine = payload.fullName?.trim() ? `<p><strong>Name:</strong> ${escapeHtml(payload.fullName)}</p>` : ""
  const noteLine = payload.clientNote?.trim()
    ? `<p><strong>Client note:</strong> ${escapeHtml(payload.clientNote)}</p>`
    : ""

  await sendToMany(staffEmails, {
    subject: `[Portal] Existing client access request — ${payload.email}`,
    html: `
      <p>A new <strong>existing client portal access request</strong> needs review.</p>
      <p><strong>Email:</strong> ${escapeHtml(payload.email)}</p>
      ${nameLine}
      ${noteLine}
      <p><a href="${queueUrl}" style="display:inline-block;margin:16px 0;padding:12px 20px;background:#1B3D72;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Open access request queue</a></p>
      <p style="font-size:13px;color:#64748b;">Approve after verifying the client file, then send the one-time portal invite from the staff console.</p>
    `,
    idempotencyKey: `ec-access-staff-${payload.requestId}`,
  })
}

/** Confirm to the client that their request was received. */
export async function notifyClientAccessRequestReceived(payload: AccessRequestNotifyPayload) {
  await sendTransactionalEmail({
    to: payload.email,
    subject: "We received your portal access request — Rick Accounting",
    html: `
      <p>Hi${payload.fullName?.trim() ? ` ${escapeHtml(payload.fullName.trim())}` : ""},</p>
      <p>We received your request for access to the <strong>Rick Accounting</strong> client portal.</p>
      <p>Our office will verify that your email matches our client files. If approved, you will receive a separate email with a secure one-time link to create your portal account.</p>
      <p>This usually takes one business day. If you do not hear from us, contact the office directly.</p>
      <p style="font-size:13px;color:#64748b;">Please do not reply to this automated message.</p>
    `,
    idempotencyKey: `ec-access-client-received-${payload.requestId}`,
  })
}

/** Notify client when staff denies their access request. */
export async function notifyClientAccessRequestDenied(payload: {
  requestId: string
  email: string
  fullName: string | null
  denialReason: string | null
}) {
  const reason = payload.denialReason?.trim() || "We could not match this email to our client records."
  await sendTransactionalEmail({
    to: payload.email,
    subject: "Portal access request update — Rick Accounting",
    html: `
      <p>Hi${payload.fullName?.trim() ? ` ${escapeHtml(payload.fullName.trim())}` : ""},</p>
      <p>We reviewed your request for client portal access and are unable to approve it at this time.</p>
      <p><strong>Note from our office:</strong> ${escapeHtml(reason)}</p>
      <p>If you believe this is an error, contact us with the email address we have on file for your account.</p>
      <p style="font-size:13px;color:#64748b;">You can submit a new request from our website if your situation changes.</p>
    `,
    idempotencyKey: `ec-access-client-denied-${payload.requestId}`,
  })
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}
