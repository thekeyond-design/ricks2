"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getStaffAccessRole } from "@/lib/staff-access"
import { getStaffAdminBasePath, staffAdminPage, staffSignInUrl } from "@/lib/staff-console-path"
import {
  generateExistingCustomerRawToken,
  hashExistingCustomerToken,
  normalizeInviteEmail,
} from "@/lib/existing-customer-invite"
import { notifyClientAccessRequestDenied } from "@/lib/existing-customer-access-notifications"
import { sendTransactionalEmail } from "@/lib/resend-mail"
import { isResendOutboundConfigured } from "@/lib/email-outbound"
import type { ExistingCustomerAccessRequestStatus } from "@/types/database"

export type SendInviteResult =
  | { ok: true; signupUrl: string; emailSent: boolean }
  | { ok: false; error: string }

export type SendStaffInviteResult =
  | { ok: true; email: string }
  | { ok: false; error: string }

export type ReviewAccessRequestResult = { ok: true } | { ok: false; error: string }

function siteBaseUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://ricksaccounting.com"
}

function revalidateInvitePaths() {
  const adminBase = getStaffAdminBasePath()
  revalidatePath(`${adminBase}/access-invites`)
  revalidatePath(`${adminBase}/dashboard`)
}

async function requireStaffUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, error: "Unauthorized" }
  const access = await getStaffAccessRole(supabase, user)
  if (!access) return { ok: false as const, error: "Forbidden" }
  return { ok: true as const, user, access }
}

async function createExistingCustomerInvite(opts: {
  email: string
  invitedBy: string
  note: string | null
  expiresDays?: number
}) {
  const expiresDays = opts.expiresDays ?? 14
  const rawToken = generateExistingCustomerRawToken()
  const tokenHash = hashExistingCustomerToken(rawToken)
  const expiresAt = new Date(Date.now() + expiresDays * 24 * 60 * 60 * 1000).toISOString()

  const admin = createAdminClient()
  const { data: inviteRow, error: insErr } = await admin
    .from("existing_customer_invites")
    .insert({
      email_normalized: opts.email,
      token_hash: tokenHash,
      invited_by: opts.invitedBy,
      note: opts.note,
      expires_at: expiresAt,
    } as never)
    .select("id")
    .single()

  if (insErr || !inviteRow) {
    throw new Error(insErr?.message ?? "Failed to create invite")
  }

  const signupUrl = `${siteBaseUrl()}/signup?ec=${encodeURIComponent(rawToken)}`
  let emailSent = false

  if (isResendOutboundConfigured()) {
    const html = `
      <p>Hi,</p>
      <p>You can now create your secure client portal for <strong>Rick Accounting Inc.</strong> using the link below. This link is for <strong>existing clients</strong> only and expires on <strong>${new Date(expiresAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</strong>.</p>
      <p><a href="${signupUrl}" style="display:inline-block;margin:16px 0;padding:12px 20px;background:#1B3D72;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Create portal account</a></p>
      <p>If the button does not work, paste this URL into your browser:<br /><span style="word-break:break-all;font-size:13px;">${signupUrl}</span></p>
      <p>Use the <strong>same email address</strong> this message was sent to when you sign up.</p>
      <p>If you did not expect this email, you can ignore it.</p>
    `
    const sent = await sendTransactionalEmail({
      to: opts.email,
      subject: "Your Rick Accounting client portal invite",
      html,
      idempotencyKey: `ec-invite-${tokenHash.slice(0, 24)}-${Date.now()}`,
    })
    emailSent = sent.ok
  }

  return {
    inviteId: (inviteRow as { id: string }).id,
    signupUrl,
    emailSent,
  }
}

export async function sendExistingCustomerPortalInvite(formData: FormData): Promise<SendInviteResult> {
  const emailRaw = (formData.get("email") as string | null)?.trim() ?? ""
  const note = (formData.get("note") as string | null)?.trim() || null
  const daysRaw = Number(formData.get("expiresDays") ?? 14)
  const expiresDays = Number.isFinite(daysRaw) ? Math.min(90, Math.max(1, Math.floor(daysRaw))) : 14

  const email = normalizeInviteEmail(emailRaw)
  if (!email || !email.includes("@")) {
    return { ok: false, error: "Enter a valid email address." }
  }

  const gate = await requireStaffUser()
  if (!gate.ok) return { ok: false, error: gate.error }

  try {
    const result = await createExistingCustomerInvite({
      email,
      invitedBy: gate.user.id,
      note,
      expiresDays,
    })
    revalidateInvitePaths()
    return { ok: true, signupUrl: result.signupUrl, emailSent: result.emailSent }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not create invite"
    if (message.includes("Missing Supabase admin")) {
      return { ok: false, error: "Server configuration missing service role for invites." }
    }
    return { ok: false, error: message }
  }
}

export async function reviewAccessRequest(formData: FormData): Promise<ReviewAccessRequestResult> {
  const requestId = (formData.get("requestId") as string | null)?.trim() ?? ""
  const decision = (formData.get("decision") as string | null)?.trim() ?? ""
  const denialReason = (formData.get("denialReason") as string | null)?.trim() || null

  if (!requestId) return { ok: false, error: "Missing request." }
  if (decision !== "approve" && decision !== "deny") return { ok: false, error: "Invalid decision." }

  const gate = await requireStaffUser()
  if (!gate.ok) return { ok: false, error: gate.error }

  try {
    const admin = createAdminClient()
    const { data: row } = await admin
      .from("existing_customer_access_requests")
      .select("id, status, email_normalized, full_name")
      .eq("id", requestId)
      .maybeSingle()

    const req = row as {
      id?: string
      status?: ExistingCustomerAccessRequestStatus
      email_normalized?: string
      full_name?: string | null
    } | null
    if (!req?.id) return { ok: false, error: "Request not found." }
    if (req.status !== "pending") return { ok: false, error: "This request was already reviewed." }

    const denialNote = decision === "deny" ? denialReason ?? "Not matched to client files." : null
    const nextStatus: ExistingCustomerAccessRequestStatus = decision === "approve" ? "approved" : "denied"
    const { error } = await admin
      .from("existing_customer_access_requests")
      .update({
        status: nextStatus,
        reviewed_by: gate.user.id,
        reviewed_at: new Date().toISOString(),
        denial_reason: denialNote,
        updated_at: new Date().toISOString(),
      } as never)
      .eq("id", requestId)
      .eq("status", "pending")

    if (error) return { ok: false, error: error.message }

    if (decision === "deny" && req.email_normalized) {
      void notifyClientAccessRequestDenied({
        requestId,
        email: req.email_normalized,
        fullName: req.full_name ?? null,
        denialReason: denialNote,
      })
    }

    revalidateInvitePaths()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Review failed" }
  }
}

export async function sendInviteForAccessRequest(formData: FormData): Promise<SendInviteResult> {
  const requestId = (formData.get("requestId") as string | null)?.trim() ?? ""
  if (!requestId) return { ok: false, error: "Missing request." }

  const gate = await requireStaffUser()
  if (!gate.ok) return { ok: false, error: gate.error }

  try {
    const admin = createAdminClient()
    const { data: row } = await admin
      .from("existing_customer_access_requests")
      .select("id, email_normalized, full_name, client_note, status")
      .eq("id", requestId)
      .maybeSingle()

    const req = row as {
      id?: string
      email_normalized?: string
      full_name?: string | null
      client_note?: string | null
      status?: ExistingCustomerAccessRequestStatus
    } | null

    if (!req?.id || !req.email_normalized) return { ok: false, error: "Request not found." }
    if (req.status === "invited") return { ok: false, error: "Invite already sent for this request." }
    if (req.status !== "approved") {
      return { ok: false, error: "Approve the request before sending an invite." }
    }

    const noteParts = [req.full_name?.trim(), req.client_note?.trim()].filter(Boolean)
    const result = await createExistingCustomerInvite({
      email: req.email_normalized,
      invitedBy: gate.user.id,
      note: noteParts.length ? noteParts.join(" · ") : null,
    })

    const { error: updErr } = await admin
      .from("existing_customer_access_requests")
      .update({
        status: "invited",
        invite_id: result.inviteId,
        updated_at: new Date().toISOString(),
      } as never)
      .eq("id", requestId)
      .eq("status", "approved")

    if (updErr) return { ok: false, error: updErr.message }

    revalidateInvitePaths()
    return { ok: true, signupUrl: result.signupUrl, emailSent: result.emailSent }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not send invite"
    return { ok: false, error: message }
  }
}

export async function sendStaffPortalInvite(formData: FormData): Promise<SendStaffInviteResult> {
  const emailRaw = (formData.get("email") as string | null)?.trim() ?? ""
  const fullName = (formData.get("fullName") as string | null)?.trim() ?? ""
  const roleRaw = (formData.get("role") as string | null)?.trim() ?? "staff"
  const role = roleRaw === "admin" ? "admin" : "staff"

  const email = normalizeInviteEmail(emailRaw)
  if (!email || !email.includes("@")) {
    return { ok: false, error: "Enter a valid email address." }
  }
  if (fullName.length < 2) {
    return { ok: false, error: "Enter the staff member's full name." }
  }

  const gate = await requireStaffUser()
  if (!gate.ok) return { ok: false, error: gate.error }
  if (gate.access !== "admin") {
    return { ok: false, error: "Only admins can invite staff members." }
  }

  try {
    const admin = createAdminClient()
    const redirectTo = `${siteBaseUrl()}${staffSignInUrl(staffAdminPage("/dashboard"))}`

    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      redirectTo,
    })

    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        return {
          ok: false,
          error: "That email already has an account. Ask your developer to update their role, or use a different email.",
        }
      }
      return { ok: false, error: error.message }
    }

    const invitedUserId = data.user?.id
    if (invitedUserId) {
      await admin.from("profiles").update({ role, full_name: fullName } as never).eq("id", invitedUserId)
      await admin.auth.admin.updateUserById(invitedUserId, {
        app_metadata: { role },
      })
    }

    revalidateInvitePaths()
    return { ok: true, email }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not send staff invite"
    if (message.includes("Missing Supabase admin")) {
      return { ok: false, error: "Server configuration missing service role for staff invites." }
    }
    return { ok: false, error: message }
  }
}
