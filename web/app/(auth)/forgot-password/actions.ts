"use server"

import { createClient } from "@/lib/supabase/server"

export async function requestPasswordReset(formData: FormData) {
  const email = formData.get("email") as string

  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
  })

  // Always return success — don't confirm whether the email exists
  return { success: true }
}
