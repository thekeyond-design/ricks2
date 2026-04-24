"use server"

import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function ensureClientRecord(userId: string): Promise<string | null> {
  const supabase = await createClient()

  const { data: existingRows } = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)

  const existing = ((existingRows ?? []) as { id: string }[])[0]
  if (existing) return existing.id

  const admin = createAdminClient()

  // Recover orphaned accounts that were missing the profile trigger row.
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle()

  if (!profile) {
    const { data: authUser } = await admin.auth.admin.getUserById(userId)
    const fullName =
      (authUser.user?.user_metadata?.full_name as string | undefined) ?? null
    const role =
      (authUser.user?.app_metadata?.role as "client" | "staff" | "admin" | undefined) ??
      "client"

    const { error: profileInsertError } = await admin.from("profiles").insert({
      id: userId,
      full_name: fullName,
      role,
    } as never)

    if (profileInsertError) return null
  }

  const { data: created, error: clientInsertError } = await admin
    .from("clients")
    .insert({ profile_id: userId } as never)
    .select("id")
    .single()

  if (clientInsertError || !created) return null
  return (created as { id: string }).id
}
