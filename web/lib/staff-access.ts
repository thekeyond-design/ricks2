import type { User } from "@supabase/supabase-js"
import { createAdminClient } from "@/lib/supabase/admin"
import type { createClient } from "@/lib/supabase/server"

type SupabaseServer = Awaited<ReturnType<typeof createClient>>

function normalizeRole(role: unknown): string | null {
  if (typeof role !== "string") return null
  const n = role.trim().toLowerCase()
  return n.length ? n : null
}

/**
 * Whether this user may use the staff console. Uses the anon session read first, then
 * a service-role read of the same row so RLS or stale JWT metadata cannot lock out a real admin.
 */
export async function getStaffAccessRole(
  supabase: SupabaseServer,
  user: User
): Promise<"staff" | "admin" | null> {
  const { data: anonRow } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  let r = normalizeRole((anonRow as { role?: string } | null)?.role)
  if (r === "staff" || r === "admin") return r

  try {
    const admin = createAdminClient()
    const { data: dbRow } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle()
    r = normalizeRole((dbRow as { role?: string } | null)?.role)
    if (r === "staff" || r === "admin") return r
  } catch {
    /* SUPABASE_SERVICE_ROLE_KEY missing (local) */
  }

  const meta =
    normalizeRole(user.user_metadata?.role) ?? normalizeRole(user.app_metadata?.role)
  if (meta === "staff" || meta === "admin") return meta

  return null
}
