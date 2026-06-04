import { createClient } from "@/lib/supabase/server"
import { sanitizePostLoginPath } from "@/lib/safe-post-login-path"
import { consumeExistingCustomerInviteIfPending } from "@/lib/existing-customer-invite"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = sanitizePostLoginPath(searchParams.get("next"))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        const inviteId =
          typeof user?.user_metadata?.existing_customer_invite_id === "string"
            ? user.user_metadata.existing_customer_invite_id
            : null
        if (inviteId && user?.email) {
          await consumeExistingCustomerInviteIfPending(inviteId, user.email)
        }
        if (user?.id) {
          await ensureClientRecord(user.id)
        }
      } catch {
        /* invite consume / client bootstrap is best-effort */
      }

      return NextResponse.redirect(new URL(next, origin).toString())
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth_callback_failed", origin).toString())
}
