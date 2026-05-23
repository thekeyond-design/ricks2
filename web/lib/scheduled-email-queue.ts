import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"
import {
  buildAbandonQuoteEmail,
  buildBookingConfirmation,
  buildBookingReminder,
  buildNoUploadEmail,
  buildNurtureLeadEmail,
  buildPaidNoSignupEmail,
  buildPostFiledBookkeepingEmail,
  buildPostFiledEstateReferralEmail,
  buildPostFiledSubscriptionEmail,
  buildPostFiledTaxPlanningEmail,
  buildReferralReminderSoftEmail,
  buildReviewRequestMilestoneEmail,
} from "@/lib/email-templates"
import { isResendOutboundConfigured } from "@/lib/email-outbound"
import { sendTransactionalEmail } from "@/lib/resend-mail"
import { getStripeServerClient } from "@/lib/stripe/server"

type Admin = SupabaseClient<Database>

export type ScheduledEmailRow = {
  id: string
  template_key: string
  to_email: string
  idempotency_key: string
  run_at: string
  status: string
  payload: Record<string, unknown>
}

const NURTURE_DAYS = [1, 2, 4, 6, 10] as const

function addDays(iso: string, days: number): string {
  const t = new Date(iso).getTime() + days * 24 * 60 * 60 * 1000
  return new Date(t).toISOString()
}

export async function enqueueLeadNurtureSequence(
  admin: Admin,
  input: { captureId: string; email: string; fullName: string | null; createdAt: string }
) {
  if (!isResendOutboundConfigured()) return

  const first = input.fullName?.split(/\s+/)[0] ?? null
  for (const d of NURTURE_DAYS) {
    const idempotencyKey = `nurture-lead/${input.captureId}/d${d}`
    const { error } = await admin.from("scheduled_emails").insert({
      template_key: `nurture_lead_d${d}`,
      to_email: input.email.toLowerCase(),
      idempotency_key: idempotencyKey,
      run_at: addDays(input.createdAt, d),
      status: "pending",
      payload: { first_name: first, capture_id: input.captureId },
    } as never)
    if (error && error.code !== "23505") throw new Error(error.message)
  }
}

export async function enqueuePaidNoSignupReminders(
  admin: Admin,
  input: { quoteToken: string; email: string }
) {
  if (!isResendOutboundConfigured()) return

  const email = input.email.toLowerCase()
  const rows = [
    { run_after_hours: 24, suffix: "d1" as const },
    { run_after_hours: 72, suffix: "d3" as const },
  ]
  const now = Date.now()
  for (const r of rows) {
    const idempotencyKey = `paid-no-signup/${input.quoteToken}/${r.suffix}`
    const { error } = await admin.from("scheduled_emails").insert({
      template_key: `paid_no_signup_${r.suffix}`,
      to_email: email,
      idempotency_key: idempotencyKey,
      run_at: new Date(now + r.run_after_hours * 60 * 60 * 1000).toISOString(),
      status: "pending",
      payload: { quote_token: input.quoteToken },
    } as never)
    if (error && error.code !== "23505") throw new Error(error.message)
  }
}

export async function cancelPendingForQuoteToken(admin: Admin, quoteToken: string) {
  await admin
    .from("scheduled_emails")
    .update({ status: "cancelled" } as never)
    .eq("status", "pending")
    .in("template_key", ["paid_no_signup_d1", "paid_no_signup_d3"])
    .contains("payload", { quote_token: quoteToken })
}

export async function cancelPendingAbandonQuoteForToken(admin: Admin, quoteToken: string) {
  await admin
    .from("scheduled_emails")
    .update({ status: "cancelled" } as never)
    .eq("status", "pending")
    .eq("template_key", "abandon_quote_checkout")
    .contains("payload", { quote_token: quoteToken })
}

export async function cancelBookingEmailsForCalUid(admin: Admin, calUid: string) {
  await admin
    .from("scheduled_emails")
    .update({ status: "cancelled" } as never)
    .eq("status", "pending")
    .filter("payload->>cal_uid", "eq", calUid)
}

export async function scanStaleCheckoutQuotes(admin: Admin, limit = 15) {
  if (!isResendOutboundConfigured()) return

  let stripe: ReturnType<typeof getStripeServerClient>
  try {
    stripe = getStripeServerClient()
  } catch {
    return
  }

  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
  const { data: quotes, error } = await admin
    .from("onboarding_quotes")
    .select("id, quote_token, stripe_checkout_session_id, status, created_at")
    .eq("status", "checkout_started")
    .not("stripe_checkout_session_id", "is", null)
    .lt("created_at", cutoff)
    .limit(limit)

  if (error || !quotes?.length) return

  for (const q of quotes as {
    quote_token: string
    stripe_checkout_session_id: string | null
  }[]) {
    const sid = q.stripe_checkout_session_id
    if (!sid) continue
    let customerEmail: string | null = null
    try {
      const session = await stripe.checkout.sessions.retrieve(sid)
      customerEmail =
        session.customer_details?.email ??
        (typeof session.customer_email === "string" ? session.customer_email : null) ??
        null
    } catch {
      continue
    }
    if (!customerEmail) continue

    const idempotencyKey = `abandon-quote/${q.quote_token}`
    const { error: insErr } = await admin.from("scheduled_emails").insert({
      template_key: "abandon_quote_checkout",
      to_email: customerEmail.toLowerCase(),
      idempotency_key: idempotencyKey,
      run_at: new Date().toISOString(),
      status: "pending",
      payload: { quote_token: q.quote_token },
    } as never)
    if (insErr?.code === "23505") continue
  }
}

export async function scanClientsWithoutUploads(admin: Admin, limit = 20) {
  if (!isResendOutboundConfigured()) return

  const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString()
  const { data: clients, error } = await admin
    .from("clients")
    .select("id, profile_id, created_at")
    .lt("created_at", cutoff)
    .order("created_at", { ascending: true })
    .limit(limit)

  if (error || !clients?.length) return

  for (const c of clients as { id: string; profile_id: string }[]) {
    const { count, error: docErr } = await admin
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("client_id", c.id)

    if (docErr || (count ?? 0) > 0) continue

    const { data: userRes, error: userErr } = await admin.auth.admin.getUserById(c.profile_id)
    if (userErr || !userRes.user?.email) continue

    const idempotencyKey = `abandon-no-upload/${c.id}`
    const { error: insErr } = await admin.from("scheduled_emails").insert({
      template_key: "signup_no_upload",
      to_email: userRes.user.email.toLowerCase(),
      idempotency_key: idempotencyKey,
      run_at: new Date().toISOString(),
      status: "pending",
      payload: { client_id: c.id },
    } as never)
    if (insErr?.code === "23505") continue
  }
}

/**
 * Security retention sweep: remove client messages + documents older than maxAgeMonths.
 * Documents are deleted from Storage bucket and then removed from DB.
 */
export async function enforcePortalRetention(admin: Admin, maxAgeMonths = 7, batch = 250) {
  if (process.env.PORTAL_RETENTION_ENABLED !== "true") {
    return
  }

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - maxAgeMonths)
  const cutoffIso = cutoff.toISOString()

  const { data: oldDocs, error: oldDocsErr } = await admin
    .from("documents")
    .select("id, file_path")
    .lt("created_at", cutoffIso)
    .order("created_at", { ascending: true })
    .limit(batch)
  if (!oldDocsErr && oldDocs?.length) {
    const docs = oldDocs as { id: string; file_path: string }[]
    const paths = docs.map((d) => d.file_path).filter(Boolean)
    if (paths.length) {
      await admin.storage.from("client-documents").remove(paths)
    }
    const ids = docs.map((d) => d.id)
    await admin.from("documents").delete().in("id", ids)
  }

  const { data: oldMessages, error: oldMessagesErr } = await admin
    .from("messages")
    .select("id")
    .lt("created_at", cutoffIso)
    .order("created_at", { ascending: true })
    .limit(batch)
  if (!oldMessagesErr && oldMessages?.length) {
    const ids = (oldMessages as { id: string }[]).map((m) => m.id)
    await admin.from("messages").delete().in("id", ids)
  }
}

export async function fetchDueScheduledEmails(admin: Admin, batch = 25) {
  const now = new Date().toISOString()
  const { data, error } = await admin
    .from("scheduled_emails")
    .select("id, template_key, to_email, idempotency_key, run_at, status, payload")
    .eq("status", "pending")
    .lte("run_at", now)
    .order("run_at", { ascending: true })
    .limit(batch)

  if (error) return []
  return (data ?? []) as ScheduledEmailRow[]
}

async function quoteStillCheckoutStarted(admin: Admin, quoteToken: string) {
  const { data } = await admin
    .from("onboarding_quotes")
    .select("status")
    .eq("quote_token", quoteToken)
    .maybeSingle()
  return (data as { status?: string } | null)?.status === "checkout_started"
}

async function quoteStillAwaitingPortalSignup(admin: Admin, quoteToken: string) {
  const { data: q } = await admin
    .from("onboarding_quotes")
    .select("status, portal_signup_at")
    .eq("quote_token", quoteToken)
    .maybeSingle()
  const row = q as { status?: string; portal_signup_at?: string | null } | null
  return Boolean(row?.status === "paid" && !row?.portal_signup_at)
}

async function returnAtLeastFiled(admin: Admin, taxReturnId: string) {
  const { data } = await admin.from("tax_returns").select("status").eq("id", taxReturnId).maybeSingle()
  const s = (data as { status?: string } | null)?.status
  return s === "filed" || s === "complete"
}

async function returnStillComplete(admin: Admin, taxReturnId: string) {
  const { data } = await admin.from("tax_returns").select("status").eq("id", taxReturnId).maybeSingle()
  return (data as { status?: string } | null)?.status === "complete"
}

function payloadTaxYear(payload: Record<string, unknown>): number {
  const y = payload.tax_year
  if (typeof y === "number" && Number.isFinite(y)) return y
  if (typeof y === "string" && Number.isFinite(Number(y))) return Number(y)
  return new Date().getFullYear() - 1
}

export async function processScheduledEmail(admin: Admin, row: ScheduledEmailRow) {
  const payload = row.payload ?? {}

  if (row.template_key === "abandon_quote_checkout") {
    const token = typeof payload.quote_token === "string" ? payload.quote_token : ""
    if (!token || !(await quoteStillCheckoutStarted(admin, token))) {
      await admin.from("scheduled_emails").update({ status: "cancelled" } as never).eq("id", row.id)
      return
    }
  }

  if (row.template_key === "paid_no_signup_d1" || row.template_key === "paid_no_signup_d3") {
    const token = typeof payload.quote_token === "string" ? payload.quote_token : ""
    if (!token || !(await quoteStillAwaitingPortalSignup(admin, token))) {
      await admin.from("scheduled_emails").update({ status: "cancelled" } as never).eq("id", row.id)
      return
    }
  }

  if (row.template_key === "signup_no_upload") {
    const clientId = typeof payload.client_id === "string" ? payload.client_id : ""
    if (clientId) {
      const { count } = await admin
        .from("documents")
        .select("id", { count: "exact", head: true })
        .eq("client_id", clientId)
      if ((count ?? 0) > 0) {
        await admin.from("scheduled_emails").update({ status: "cancelled" } as never).eq("id", row.id)
        return
      }
    }
  }

  const postFiledTemplates = new Set([
    "post_filed_tax_planning",
    "post_filed_bookkeeping",
    "post_filed_estate_referral",
    "post_filed_subscription",
  ])
  if (postFiledTemplates.has(row.template_key)) {
    const tid = typeof payload.tax_return_id === "string" ? payload.tax_return_id : ""
    if (!tid || !(await returnAtLeastFiled(admin, tid))) {
      await admin.from("scheduled_emails").update({ status: "cancelled" } as never).eq("id", row.id)
      return
    }
  }

  if (row.template_key === "review_request_milestone" || row.template_key === "referral_reminder_soft") {
    const tid = typeof payload.tax_return_id === "string" ? payload.tax_return_id : ""
    if (!tid || !(await returnStillComplete(admin, tid))) {
      await admin.from("scheduled_emails").update({ status: "cancelled" } as never).eq("id", row.id)
      return
    }
  }

  if (!isResendOutboundConfigured()) {
    return
  }

  let subject = ""
  let html = ""

  if (row.template_key.startsWith("nurture_lead_d")) {
    const day = Number(row.template_key.replace("nurture_lead_d", "")) as 1 | 2 | 4 | 6 | 10
    if (!([1, 2, 4, 6, 10] as const).includes(day)) {
      await admin
        .from("scheduled_emails")
        .update({ status: "failed", last_error: "bad nurture day" } as never)
        .eq("id", row.id)
      return
    }
    const first = typeof payload.first_name === "string" ? payload.first_name : null
    ;({ subject, html } = buildNurtureLeadEmail(day, first))
  } else if (row.template_key === "abandon_quote_checkout") {
    ;({ subject, html } = buildAbandonQuoteEmail())
  } else if (row.template_key === "paid_no_signup_d1") {
    const token = String(payload.quote_token ?? "")
    ;({ subject, html } = buildPaidNoSignupEmail("first", token))
  } else if (row.template_key === "paid_no_signup_d3") {
    const token = String(payload.quote_token ?? "")
    ;({ subject, html } = buildPaidNoSignupEmail("second", token))
  } else if (row.template_key === "signup_no_upload") {
    ;({ subject, html } = buildNoUploadEmail())
  } else if (row.template_key === "booking_confirmation") {
    ;({ subject, html } = buildBookingConfirmation({
      attendeeName: typeof payload.attendee_name === "string" ? payload.attendee_name : null,
      startLabel: typeof payload.start_label === "string" ? payload.start_label : "your scheduled time",
    }))
  } else if (row.template_key === "booking_reminder_24h") {
    ;({ subject, html } = buildBookingReminder({
      attendeeName: typeof payload.attendee_name === "string" ? payload.attendee_name : null,
      startLabel: typeof payload.start_label === "string" ? payload.start_label : "your appointment",
    }))
  } else if (row.template_key === "post_filed_tax_planning") {
    ;({ subject, html } = buildPostFiledTaxPlanningEmail(payloadTaxYear(payload)))
  } else if (row.template_key === "post_filed_bookkeeping") {
    ;({ subject, html } = buildPostFiledBookkeepingEmail(payloadTaxYear(payload)))
  } else if (row.template_key === "post_filed_estate_referral") {
    ;({ subject, html } = buildPostFiledEstateReferralEmail(payloadTaxYear(payload)))
  } else if (row.template_key === "post_filed_subscription") {
    ;({ subject, html } = buildPostFiledSubscriptionEmail(payloadTaxYear(payload)))
  } else if (row.template_key === "review_request_milestone") {
    ;({ subject, html } = buildReviewRequestMilestoneEmail(payloadTaxYear(payload)))
  } else if (row.template_key === "referral_reminder_soft") {
    ;({ subject, html } = buildReferralReminderSoftEmail(payloadTaxYear(payload)))
  } else {
    await admin
      .from("scheduled_emails")
      .update({ status: "failed", last_error: `unknown template ${row.template_key}` } as never)
      .eq("id", row.id)
    return
  }

  const send = await sendTransactionalEmail({
    to: row.to_email,
    subject,
    html,
    idempotencyKey: row.idempotency_key,
  })

  if (!send.ok) {
    await admin
      .from("scheduled_emails")
      .update({ status: "failed", last_error: send.error } as never)
      .eq("id", row.id)
    return
  }

  await admin
    .from("scheduled_emails")
    .update({ status: "sent", sent_at: new Date().toISOString(), last_error: null } as never)
    .eq("id", row.id)
}

export async function enqueueBookingFollowUp(
  admin: Admin,
  input: {
    to_email: string
    attendee_name: string | null
    start_iso: string
    start_label: string
    cal_uid: string
  }
) {
  if (!isResendOutboundConfigured()) return

  const email = input.to_email.toLowerCase()
  const start = new Date(input.start_iso)
  const reminderAt = new Date(start.getTime() - 24 * 60 * 60 * 1000)
  const now = Date.now()
  const minLead = 2 * 60 * 60 * 1000

  const { error: cErr } = await admin.from("scheduled_emails").insert({
    template_key: "booking_confirmation",
    to_email: email,
    idempotency_key: `booking-confirm/${input.cal_uid}`,
    run_at: new Date().toISOString(),
    status: "pending",
    payload: {
      attendee_name: input.attendee_name,
      start_label: input.start_label,
      cal_uid: input.cal_uid,
    },
  } as never)
  if (cErr && cErr.code !== "23505") throw new Error(cErr.message)

  if (reminderAt.getTime() > now + minLead) {
    const { error: rErr } = await admin.from("scheduled_emails").insert({
      template_key: "booking_reminder_24h",
      to_email: email,
      idempotency_key: `booking-reminder-24h/${input.cal_uid}`,
      run_at: reminderAt.toISOString(),
      status: "pending",
      payload: {
        attendee_name: input.attendee_name,
        start_label: input.start_label,
        cal_uid: input.cal_uid,
      },
    } as never)
    if (rErr && rErr.code !== "23505") throw new Error(rErr.message)
  }
}
