"use server"

import { createClient } from "@/lib/supabase/server"
import { getStaffAccessRole } from "@/lib/staff-access"

const REVEALABLE = new Set([
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL",
  "CRON_SECRET",
  "CALCOM_WEBHOOK_SECRET",
  "NEXT_PUBLIC_GA_MEASUREMENT_ID",
  "NEXT_PUBLIC_META_PIXEL_ID",
  "NEXT_PUBLIC_GOOGLE_REVIEW_URL",
])

export async function revealEnvVariable(
  name: string
): Promise<{ ok: boolean; value?: string; error?: string }> {
  if (!REVEALABLE.has(name)) {
    return { ok: false, error: "Unknown or restricted key" }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Unauthorized" }

  const access = await getStaffAccessRole(supabase, user)
  if (!access) return { ok: false, error: "Forbidden" }

  const value = process.env[name] ?? ""
  return { ok: true, value }
}
