import type { SupabaseClient } from "@supabase/supabase-js"
import { createAdminClient } from "@/lib/supabase/admin"
import { isResendOutboundConfigured } from "@/lib/email-outbound"
import type { Database, ReturnStatus } from "@/types/database"

type Admin = SupabaseClient<Database>

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

async function clientPrimaryEmail(admin: Admin, clientId: string): Promise<string | null> {
  const { data: client, error } = await admin.from("clients").select("profile_id").eq("id", clientId).maybeSingle()
  if (error || !client) return null
  const profileId = (client as { profile_id: string }).profile_id
  const { data: userRes, error: uErr } = await admin.auth.admin.getUserById(profileId)
  if (uErr || !userRes.user?.email) return null
  return userRes.user.email.toLowerCase()
}

/** After return is marked filed: upsell / retention sequence (idempotent per return). */
export async function enqueuePostFilingUpsellSequence(admin: Admin, taxReturnId: string, clientId: string) {
  if (!isResendOutboundConfigured()) return

  const to = await clientPrimaryEmail(admin, clientId)
  if (!to) return

  const { data: trMeta } = await admin.from("tax_returns").select("tax_year").eq("id", taxReturnId).maybeSingle()
  const taxYear = (trMeta as { tax_year?: number } | null)?.tax_year ?? new Date().getFullYear() - 1

  const rows: { template_key: string; idempotency_key: string; run_at: string }[] = [
    { template_key: "post_filed_tax_planning", idempotency_key: `post-filed/${taxReturnId}/tax_planning`, run_at: daysFromNow(3) },
    { template_key: "post_filed_bookkeeping", idempotency_key: `post-filed/${taxReturnId}/bookkeeping`, run_at: daysFromNow(7) },
    { template_key: "post_filed_estate_referral", idempotency_key: `post-filed/${taxReturnId}/estate`, run_at: daysFromNow(10) },
    { template_key: "post_filed_subscription", idempotency_key: `post-filed/${taxReturnId}/subscription`, run_at: daysFromNow(14) },
  ]

  for (const r of rows) {
    const { error } = await admin.from("scheduled_emails").insert({
      template_key: r.template_key,
      to_email: to,
      idempotency_key: r.idempotency_key,
      run_at: r.run_at,
      status: "pending",
      payload: { tax_return_id: taxReturnId, client_id: clientId, tax_year: taxYear },
    } as never)
    if (error && error.code !== "23505") throw new Error(error.message)
  }
}

/** After return is marked complete: review + referral touch (idempotent). */
export async function enqueueReviewReferralAfterComplete(admin: Admin, taxReturnId: string, clientId: string) {
  if (!isResendOutboundConfigured()) return

  const to = await clientPrimaryEmail(admin, clientId)
  if (!to) return

  const rows = [
    {
      template_key: "review_request_milestone",
      idempotency_key: `post-complete/${taxReturnId}/review`,
      run_at: daysFromNow(2),
    },
    {
      template_key: "referral_reminder_soft",
      idempotency_key: `post-complete/${taxReturnId}/referral`,
      run_at: daysFromNow(7),
    },
  ]

  const { data: trYear } = await admin.from("tax_returns").select("tax_year").eq("id", taxReturnId).maybeSingle()
  const taxYearComplete =
    (trYear as { tax_year?: number } | null)?.tax_year ?? new Date().getFullYear() - 1

  for (const r of rows) {
    const { error } = await admin.from("scheduled_emails").insert({
      template_key: r.template_key,
      to_email: to,
      idempotency_key: r.idempotency_key,
      run_at: r.run_at,
      status: "pending",
      payload: { tax_return_id: taxReturnId, client_id: clientId, tax_year: taxYearComplete },
    } as never)
    if (error && error.code !== "23505") throw new Error(error.message)
  }
}

export async function schedulePostServiceEmailsAfterReturnStatusChange(input: {
  taxReturnId: string
  previousStatus: ReturnStatus
  nextStatus: ReturnStatus
}) {
  if (!isResendOutboundConfigured()) return
  if (input.previousStatus === input.nextStatus) return

  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
  } catch {
    return
  }

  const { data: tr, error } = await admin
    .from("tax_returns")
    .select("client_id")
    .eq("id", input.taxReturnId)
    .maybeSingle()

  if (error || !tr) return
  const clientId = (tr as { client_id: string }).client_id

  try {
    if (input.previousStatus !== "filed" && input.nextStatus === "filed") {
      await enqueuePostFilingUpsellSequence(admin, input.taxReturnId, clientId)
    }
    if (input.previousStatus !== "complete" && input.nextStatus === "complete") {
      await enqueueReviewReferralAfterComplete(admin, input.taxReturnId, clientId)
    }
  } catch {
    /* best-effort — staff status update must succeed even if email queue fails */
  }
}
