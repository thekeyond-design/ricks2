import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

async function fetchClientIdForProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<string | null> {
  const { data: rows, error } = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)

  if (error) return null
  const row = ((rows ?? []) as { id: string }[])[0]
  return row?.id ?? null
}

/** Ensures a `clients` row exists for the signed-in auth user. */
export async function ensureClientRecord(userId: string): Promise<string | null> {
  const supabase = await createClient()

  const existing = await fetchClientIdForProfile(supabase, userId)
  if (existing) return existing

  // RLS allows clients to insert their own folder (profile_id = auth.uid()).
  const { data: selfCreated, error: selfError } = await supabase
    .from("clients")
    .insert({ profile_id: userId } as never)
    .select("id")
    .single()

  if (!selfError && selfCreated) {
    return (selfCreated as { id: string }).id
  }

  if (selfError?.code === "23505" || /unique|duplicate/i.test(selfError?.message ?? "")) {
    return fetchClientIdForProfile(supabase, userId)
  }

  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
  } catch {
    return null
  }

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

  if (clientInsertError?.code === "23505" || /unique|duplicate/i.test(clientInsertError?.message ?? "")) {
    return fetchClientIdForProfile(supabase, userId)
  }

  if (clientInsertError || !created) return null
  return (created as { id: string }).id
}
