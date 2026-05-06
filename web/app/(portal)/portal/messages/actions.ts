"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { staffAdminPage } from "@/lib/staff-console-path"
import { redirect } from "next/navigation"
import { containsSensitiveIdPattern } from "@/lib/security/sensitive-input"

export async function sendClientMessage(formData: FormData) {
  const body = (formData.get("body") as string | null)?.trim() ?? ""
  if (!body) return
  if (containsSensitiveIdPattern(body)) {
    redirect("/portal/messages?error=sensitive")
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return

  const clientRes = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle()

  const clientId = (clientRes.data as { id: string } | null)?.id
  if (!clientId) return

  const windowStart = new Date(Date.now() - 60_000).toISOString()
  const { count } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("sender_id", user.id)
    .eq("sender_role", "client")
    .gte("created_at", windowStart)
  if ((count ?? 0) >= 6) {
    redirect("/portal/messages?error=rate")
  }

  const { error } = await supabase.from("messages").insert({
    client_id: clientId,
    sender_id: user.id,
    sender_role: "client",
    body,
  } as never)

  if (error) return

  revalidatePath("/portal/messages")
  revalidatePath("/portal/dashboard")
  revalidatePath(staffAdminPage("/dashboard"))
  redirect("/portal/messages?sent=1")
}

