"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import type { ReturnStatus } from "@/types/database"

export async function updateReturnStatus(returnId: string, status: ReturnStatus) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("tax_returns")
    .update({ status } as never)
    .eq("id", returnId)

  if (error) return { error: error.message }
  revalidatePath("/admin/dashboard")
  revalidatePath("/admin/clients")
  return { success: true }
}

export async function saveInternalNotes(returnId: string, notes: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("tax_returns")
    .update({ internal_notes: notes } as never)
    .eq("id", returnId)

  if (error) return { error: error.message }
  revalidatePath("/admin/clients")
  return { success: true }
}
