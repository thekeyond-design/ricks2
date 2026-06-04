"use server"

import { createAdminClient } from "@/lib/supabase/admin"
import {
  notifyClientAccessRequestReceived,
  notifyStaffOfNewAccessRequest,
} from "@/lib/existing-customer-access-notifications"
import { normalizeInviteEmail } from "@/lib/existing-customer-invite"

export type SubmitAccessRequestResult =
  | { ok: true }
  | { ok: false; error: string }

async function authUserExistsByEmail(email: string): Promise<boolean | null> {
  const admin = createAdminClient()
  let page = 1
  const perPage = 200

  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
    if (error) return null
    const found = data.users.some((u) => normalizeInviteEmail(u.email ?? "") === email)
    if (found) return true
    if (data.users.length < perPage) return false
    page += 1
  }

  return null
}

export async function submitExistingClientAccessRequest(formData: FormData): Promise<SubmitAccessRequestResult> {
  const emailRaw = (formData.get("email") as string | null)?.trim() ?? ""
  const fullName = (formData.get("fullName") as string | null)?.trim() || null
  const clientNote = (formData.get("clientNote") as string | null)?.trim() || null

  const email = normalizeInviteEmail(emailRaw)
  if (!email || !email.includes("@")) {
    return { ok: false, error: "Enter a valid email address." }
  }

  try {
    const admin = createAdminClient()

    const hasAccount = await authUserExistsByEmail(email)
    if (hasAccount === true) {
      return {
        ok: false,
        error: "An account already exists for this email. Try signing in, or contact the office if you need help.",
      }
    }

    const { data: openRequest } = await admin
      .from("existing_customer_access_requests")
      .select("id, status")
      .eq("email_normalized", email)
      .in("status", ["pending", "approved", "invited"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    const row = openRequest as { id?: string; status?: string } | null
    if (row?.status === "pending") {
      return { ok: false, error: "We already have a pending request for this email. The office will review it shortly." }
    }
    if (row?.status === "approved") {
      return { ok: false, error: "Your request was approved — watch your inbox for the portal invite from our office." }
    }
    if (row?.status === "invited") {
      return { ok: false, error: "We already sent a portal invite to this email. Check your inbox (and spam folder)." }
    }

    const { data: inserted, error: insErr } = await admin
      .from("existing_customer_access_requests")
      .insert({
        email_normalized: email,
        full_name: fullName,
        client_note: clientNote,
        status: "pending",
      } as never)
      .select("id")
      .single()

    if (insErr || !inserted) {
      if (insErr?.message.includes("one_pending_per_email") || insErr?.message.includes("duplicate")) {
        return { ok: false, error: "We already have a pending request for this email." }
      }
      if (insErr?.message.includes("relation") || insErr?.message.includes("does not exist")) {
        return { ok: false, error: "Access requests are not enabled yet. Please contact the office." }
      }
      return { ok: false, error: insErr?.message ?? "Could not save request." }
    }

    const requestId = (inserted as { id: string }).id
    const notifyPayload = { requestId, email, fullName, clientNote }

    // Await so serverless does not exit before Resend API calls complete.
    await Promise.all([
      notifyStaffOfNewAccessRequest(notifyPayload),
      notifyClientAccessRequestReceived(notifyPayload),
    ])

    return { ok: true }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not submit request"
    return { ok: false, error: message }
  }
}
