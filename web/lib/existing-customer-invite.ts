import { createHash, randomBytes } from "crypto"
import { createAdminClient } from "@/lib/supabase/admin"

export function normalizeInviteEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function generateExistingCustomerRawToken(): string {
  return randomBytes(32).toString("hex")
}

export function hashExistingCustomerToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex")
}

/** True if token exists, is not used, and not expired (for signup page gate only). */
export async function isExistingCustomerInviteTokenActive(rawToken: string): Promise<boolean> {
  if (rawToken.length < 32) return false
  try {
    const admin = createAdminClient()
    const { data, error } = await admin
      .from("existing_customer_invites")
      .select("id, expires_at, used_at")
      .eq("token_hash", hashExistingCustomerToken(rawToken))
      .maybeSingle()

    if (error || !data) return false
    const row = data as { expires_at: string; used_at: string | null }
    if (row.used_at) return false
    if (new Date(row.expires_at) < new Date()) return false
    return true
  } catch {
    return false
  }
}

export type ExistingInviteRow = {
  id: string
  email_normalized: string
  expires_at: string
  used_at: string | null
}

export async function getInviteForSignup(
  rawToken: string,
  signupEmail: string
): Promise<{ ok: true; row: ExistingInviteRow } | { ok: false; error: string }> {
  const email = normalizeInviteEmail(signupEmail)
  try {
    const admin = createAdminClient()
    const { data, error } = await admin
      .from("existing_customer_invites")
      .select("id, email_normalized, expires_at, used_at")
      .eq("token_hash", hashExistingCustomerToken(rawToken))
      .maybeSingle()

    if (error || !data) return { ok: false, error: "Invalid or unknown invite link." }
    const row = data as ExistingInviteRow
    if (row.used_at) return { ok: false, error: "This invite was already used. Ask the office for a new link." }
    if (new Date(row.expires_at) < new Date()) return { ok: false, error: "This invite expired. Ask the office for a new link." }
    if (row.email_normalized !== email) {
      return { ok: false, error: "Use the same email address this invite was sent to." }
    }
    return { ok: true, row }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Invite check failed"
    return { ok: false, error: message }
  }
}

export async function markExistingCustomerInviteUsed(inviteId: string): Promise<void> {
  const admin = createAdminClient()
  await admin
    .from("existing_customer_invites")
    .update({ used_at: new Date().toISOString() } as never)
    .eq("id", inviteId)
}

export async function consumeExistingCustomerInviteIfPending(
  inviteId: string,
  expectedEmail?: string
): Promise<void> {
  const admin = createAdminClient()
  const nowIso = new Date().toISOString()
  const normalizedEmail = expectedEmail ? normalizeInviteEmail(expectedEmail) : undefined

  let query = admin
    .from("existing_customer_invites")
    .update({ used_at: nowIso } as never)
    .eq("id", inviteId)
    .is("used_at", null)
    .gte("expires_at", nowIso)

  if (normalizedEmail) {
    query = query.eq("email_normalized", normalizedEmail)
  }

  await query
}
