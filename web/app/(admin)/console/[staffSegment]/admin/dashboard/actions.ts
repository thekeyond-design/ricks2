"use server"

import { revalidatePath } from "next/cache"
import { schedulePostServiceEmailsAfterReturnStatusChange } from "@/lib/post-service-email-queue"
import { createClient } from "@/lib/supabase/server"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"
import type { ReturnStatus } from "@/types/database"

export async function updateReturnStatus(returnId: string, status: ReturnStatus) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Unauthorized" }

  const profileRes = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  const role = (profileRes.data as { role: string } | null)?.role ?? ""
  if (role !== "staff" && role !== "admin") return { error: "Forbidden" }

  const { data: prevRow, error: fetchErr } = await supabase
    .from("tax_returns")
    .select("status, client_id")
    .eq("id", returnId)
    .single()

  if (fetchErr || !prevRow) return { error: fetchErr?.message ?? "Return not found" }

  const previousStatus = (prevRow as { status: ReturnStatus }).status
  const clientId = (prevRow as { client_id: string }).client_id

  const { error } = await supabase.from("tax_returns").update({ status } as never).eq("id", returnId)

  if (error) return { error: error.message }

  void schedulePostServiceEmailsAfterReturnStatusChange({
    taxReturnId: returnId,
    previousStatus,
    nextStatus: status,
  })

  const adminBase = getStaffAdminBasePath()
  revalidatePath(`${adminBase}/dashboard`)
  revalidatePath(`${adminBase}/clients`)
  revalidatePath(`${adminBase}/clients/${clientId}`)
  revalidatePath("/portal/dashboard")
  revalidatePath("/portal/status")

  return { success: true }
}

export async function saveInternalNotes(returnId: string, notes: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("tax_returns")
    .update({ internal_notes: notes } as never)
    .eq("id", returnId)

  if (error) return { error: error.message }
  revalidatePath(`${getStaffAdminBasePath()}/clients`)
  return { success: true }
}
