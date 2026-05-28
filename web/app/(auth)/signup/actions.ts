"use server"

import { z } from "zod"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { cancelPendingForQuoteToken } from "@/lib/scheduled-email-queue"
import {
  consumeExistingCustomerInviteIfPending,
  getInviteForSignup,
  normalizeInviteEmail,
} from "@/lib/existing-customer-invite"
import { redirect } from "next/navigation"

async function ensureClientFolderForProfile(profileId: string) {
  const admin = createAdminClient()
  const { data: existingRows } = await admin
    .from("clients")
    .select("id")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: true })
    .limit(1)
  if ((existingRows ?? []).length > 0) return
  await admin.from("clients").insert({ profile_id: profileId } as never)
}

export async function signUp(formData: FormData) {
  const fullName = (formData.get("full_name") as string | null)?.trim() ?? ""
  const email = (formData.get("email") as string | null)?.trim() ?? ""
  const password = formData.get("password") as string
  const quoteTokenRaw = (formData.get("quote") as string | null)?.trim() ?? ""
  const ecRaw = (formData.get("existing_customer") as string | null)?.trim() ?? ""

  if (ecRaw.length >= 32) {
    const gate = await getInviteForSignup(ecRaw, email)
    if (!gate.ok) {
      return { error: gate.error }
    }

    const siteBase = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? ""
    const postConfirm = encodeURIComponent("/portal/dashboard?onboarding=1")

    const supabase = await createClient()
    const { data: signUpData, error } = await supabase.auth.signUp({
      email: normalizeInviteEmail(email),
      password,
      options: {
        data: {
          full_name: fullName,
          role: "client",
          signup_via: "existing_customer_invite",
          existing_customer_invite_id: gate.row.id,
        },
        emailRedirectTo: `${siteBase}/auth/callback?next=${postConfirm}`,
      },
    })

    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        return { error: "An account with this email already exists. Try signing in." }
      }
      return { error: error.message }
    }

    if (signUpData.session) {
      try {
        await consumeExistingCustomerInviteIfPending(gate.row.id, email)
      } catch {
        /* invite consume best-effort */
      }
    }
    try {
      const newUserId = signUpData.user?.id
      if (newUserId) await ensureClientFolderForProfile(newUserId)
    } catch {
      /* folder bootstrap best-effort */
    }

    redirect("/signup/confirm")
  }

  const quoteToken = z.string().uuid().safeParse(quoteTokenRaw)
  if (!quoteToken.success) {
    return {
      error:
        "Use the link from after checkout, or an existing-client invite from our office. See “Existing client” on the sign-in page.",
    }
  }

  try {
    const admin = createAdminClient()
    const { data: quote, error: quoteError } = await admin
      .from("onboarding_quotes")
      .select("status")
      .eq("quote_token", quoteToken.data)
      .single()

    const quoteStatus = (quote as { status?: string } | null)?.status
    if (quoteError || !quoteStatus || quoteStatus !== "paid") {
      return { error: "Payment is required before account creation. Please complete checkout first." }
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Signup gate error"
    if (message.includes("Missing Supabase admin")) {
      return { error: "Onboarding gate is not configured on this deployment yet." }
    }
    return { error: message }
  }

  const siteBase = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? ""
  const postConfirm = encodeURIComponent("/portal/dashboard?onboarding=1")

  const supabase = await createClient()
  const { data: signUpData, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, role: "client", onboarding_quote_token: quoteToken.data },
      emailRedirectTo: `${siteBase}/auth/callback?next=${postConfirm}`,
    },
  })

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { error: "An account with this email already exists. Try signing in." }
    }
    return { error: error.message }
  }

  try {
    const admin = createAdminClient()
    const newUserId = signUpData.user?.id
    if (newUserId) await ensureClientFolderForProfile(newUserId)
    await admin
      .from("onboarding_quotes")
      .update({ portal_signup_at: new Date().toISOString() } as never)
      .eq("quote_token", quoteToken.data)
    await cancelPendingForQuoteToken(admin, quoteToken.data)
  } catch {
    /* follow-up emails may still be cancelled on next cron if column missing */
  }

  redirect("/signup/confirm")
}
