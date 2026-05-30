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
import { sendTransactionalEmail } from "@/lib/resend-mail"
import { isResendOutboundConfigured } from "@/lib/email-outbound"

export type SendInviteResult =
  | { ok: true; signupUrl: string; emailSent: boolean }
  | { ok: false; error: string }

export type SendStaffInviteResult =
  | { ok: true; email: string }
  | { ok: false; error: string }

function siteBaseUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://ricksaccounting.com"
}

function revalidateInvitePaths() {
  const adminBase = getStaffAdminBasePath()
  revalidatePath(`${adminBase}/access-invites`)
  revalidatePath(`${adminBase}/dashboard`)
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

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Unauthorized" }

  const access = await getStaffAccessRole(supabase, user)
  if (!access) return { ok: false, error: "Forbidden" }

  const rawToken = generateExistingCustomerRawToken()
  const tokenHash = hashExistingCustomerToken(rawToken)
  const expiresAt = new Date(Date.now() + expiresDays * 24 * 60 * 60 * 1000).toISOString()

  try {
    const admin = createAdminClient()
    const { error: insErr } = await admin.from("existing_customer_invites").insert({
      email_normalized: email,
      token_hash: tokenHash,
      invited_by: user.id,
      note,
      expires_at: expiresAt,
    } as never)

    if (insErr) {
      return { ok: false, error: insErr.message }
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not create invite"
    if (message.includes("Missing Supabase admin")) {
      return { ok: false, error: "Server configuration missing service role for invites." }
    }
    return { ok: false, error: message }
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
      to: email,
      subject: "Your Rick Accounting client portal invite",
      html,
      idempotencyKey: `ec-invite-${tokenHash.slice(0, 24)}-${Date.now()}`,
    })
    emailSent = sent.ok
  }

  revalidateInvitePaths()
  return { ok: true, signupUrl, emailSent }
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

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Unauthorized" }

  const access = await getStaffAccessRole(supabase, user)
  if (access !== "admin") {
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
        return { ok: false, error: "That email already has an account. Ask your developer to update their role, or use a different email." }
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
