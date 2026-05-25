"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

type OnboardingResult = { ok: true } | { error: string }

function normalizeStateCode(input: string): string {
  return input.trim().toUpperCase()
}

export async function completePortalOnboarding(formData: FormData): Promise<OnboardingResult> {
  const primaryStateRaw = (formData.get("primaryState") as string | null)?.trim() ?? ""
  const multiStateRaw = (formData.get("multiStateFiler") as string | null)?.trim()
  const movedRaw = (formData.get("movedThisYear") as string | null)?.trim()
  const filingStatesRaw = (formData.get("filingStates") as string | null)?.trim() ?? ""
  const needsRaw = (formData.get("needsBookkeeping") as string | null)?.trim()
  const qboRaw = (formData.get("usesQuickbooks") as string | null)?.trim()

  if (!primaryStateRaw) {
    return { error: "Please select your primary state." }
  }
  if (multiStateRaw !== "yes" && multiStateRaw !== "no") {
    return { error: "Please answer whether you file in more than one state." }
  }
  if (movedRaw !== "yes" && movedRaw !== "no") {
    return { error: "Please answer whether you moved states this year." }
  }
  if (needsRaw !== "yes" && needsRaw !== "no") {
    return { error: "Please answer whether you need bookkeeping support." }
  }

  if (needsRaw === "yes" && qboRaw !== "yes" && qboRaw !== "no") {
    return { error: "Please answer whether you already use QuickBooks Online." }
  }

  const needsBookkeeping = needsRaw === "yes"
  const usesQuickbooks = needsBookkeeping ? qboRaw === "yes" : false
  const bookkeepingMode = usesQuickbooks ? "quickbooks_partner" : "full_agent"
  const primaryState = normalizeStateCode(primaryStateRaw)
  const multiStateFiler = multiStateRaw === "yes"
  const movedThisYear = movedRaw === "yes"
  const otherStates = filingStatesRaw
    .split(",")
    .map((s) => normalizeStateCode(s))
    .filter((s) => s.length > 0)
    .filter((s, idx, arr) => arr.indexOf(s) === idx)
    .filter((s) => s !== primaryState)
  const filingStates = multiStateFiler ? [primaryState, ...otherStates] : [primaryState]

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Please sign in again and retry." }

  const admin = createAdminClient()
  const { error } = await admin
    .from("clients")
    .update({
      primary_state: primaryState,
      multi_state_filer: multiStateFiler,
      moved_this_year: movedThisYear,
      filing_states: filingStates,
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
