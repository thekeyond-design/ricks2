"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

export async function claimIntakeSnapshot(snapshotId: string, linkToken: string) {
  const id = snapshotId.trim()
  const token = linkToken.trim()
  if (!id || !token) return { ok: false as const, error: "missing" }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, error: "auth" }

  // Minimal Database type leaves Schema RPC args inferred as `never` in this Supabase version.
  const { data, error } = await supabase.rpc(
    "claim_intake_snapshot",
    { p_id: id, p_token: token } as never,
  )

  if (error) return { ok: false as const, error: error.message }
  if (data !== true) return { ok: false as const, error: "not_claimed" }

  revalidatePath("/portal/dashboard")
  revalidatePath("/portal/messages")
  return { ok: true as const }
}
