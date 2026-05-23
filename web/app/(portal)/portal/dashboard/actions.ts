"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

type OnboardingResult = { ok: true } | { error: string }

export async function completePortalOnboarding(formData: FormData): Promise<OnboardingResult> {
  const needsRaw = (formData.get("needsBookkeeping") as string | null)?.trim()
  const qboRaw = (formData.get("usesQuickbooks") as string | null)?.trim()

  if (needsRaw !== "yes" && needsRaw !== "no") {
    return { error: "Please answer whether you need bookkeeping support." }
  }

  if (needsRaw === "yes" && qboRaw !== "yes" && qboRaw !== "no") {
    return { error: "Please answer whether you already use QuickBooks Online." }
  }

  const needsBookkeeping = needsRaw === "yes"
  const usesQuickbooks = needsBookkeeping ? qboRaw === "yes" : false
  const bookkeepingMode = usesQuickbooks ? "quickbooks_partner" : "full_agent"

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Please sign in again and retry." }

  const admin = createAdminClient()
  const { error } = await admin
    .from("clients")
    .update({
      needs_bookkeeping: needsBookkeeping,
      uses_quickbooks: usesQuickbooks,
      bookkeeping_mode: bookkeepingMode,
      onboarding_completed_at: new Date().toISOString(),
    } as never)
    .eq("profile_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/portal/dashboard")
  revalidatePath("/portal/status")
  return { ok: true }
}
