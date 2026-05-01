"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { staffAdminPage } from "@/lib/staff-console-path"

export async function sendStaffMessage(formData: FormData) {
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const body = (formData.get("body") as string | null)?.trim() ?? ""

  if (!clientId) return
  if (!body) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const profileRes = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()
  const role = (profileRes.data as { role: string } | null)?.role ?? ""
  if (role !== "staff" && role !== "admin") return

  const { error } = await supabase.from("messages").insert({
    client_id: clientId,
    sender_id: user.id,
    sender_role: "staff",
    body,
  } as never)

  if (error) return

  revalidatePath(staffAdminPage(`/clients/${clientId}`))
  revalidatePath(staffAdminPage("/dashboard"))
  revalidatePath("/portal/messages")
  revalidatePath("/portal/dashboard")
}

