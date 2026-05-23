"use server"

import { createClient } from "@/lib/supabase/server"
import { getStaffAccessRole } from "@/lib/staff-access"

const REVEALABLE_PUBLIC = new Set([
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "RESEND_FROM_EMAIL",
  "NEXT_PUBLIC_GA_MEASUREMENT_ID",
  "NEXT_PUBLIC_META_PIXEL_ID",
  "NEXT_PUBLIC_GOOGLE_REVIEW_URL",
])

const REVEALABLE_ADMIN_ONLY = new Set(["RESEND_API_KEY"])

export async function revealEnvVariable(
  name: string
): Promise<{ ok: boolean; value?: string; error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Unauthorized" }

  const access = await getStaffAccessRole(supabase, user)
  if (!access) return { ok: false, error: "Forbidden" }

  if (REVEALABLE_ADMIN_ONLY.has(name) && access !== "admin") {
    return { ok: false, error: "Admin only" }
  }

  if (!REVEALABLE_PUBLIC.has(name) && !REVEALABLE_ADMIN_ONLY.has(name)) {
    return { ok: false, error: "Unknown or restricted key" }
  }

  const value = process.env[name] ?? ""
  return { ok: true, value }
}
