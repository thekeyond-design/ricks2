"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { containsSensitiveIdPattern } from "@/lib/security/sensitive-input"
import { redirect } from "next/navigation"

const QUESTION_KEYS = [
  "w2_income",
  "self_employed",
  "retirement_distributions",
  "marketplace_1095a",
  "dependents_changed",
  "childcare_or_tuition",
  "home_purchase_sale",
  "crypto_or_investments",
  "business_activity_changed",
  "irs_letters",
  "additional_notes",
] as const

export async function saveOrganizer(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) return

  const taxYear = Number(formData.get("tax_year")) || new Date().getFullYear() - 1
  const notes = String(formData.get("additional_notes") ?? "").trim()
  if (containsSensitiveIdPattern(notes)) {
    redirect("/portal/organizer?error=sensitive")
  }

  const windowStart = new Date(Date.now() - 60_000).toISOString()
  const { count } = await supabase
    .from("organizer_answers")
    .select("id", { count: "exact", head: true })
    .eq("client_id", clientId)
    .eq("tax_year", taxYear)
    .gte("updated_at", windowStart)
  if ((count ?? 0) >= 20) {
    redirect("/portal/organizer?error=rate")
  }

  const payload = QUESTION_KEYS.map((key) => {
    if (key === "additional_notes") {
      return {
        client_id: clientId,
        tax_year: taxYear,
        question_key: key,
        answer: notes,
      }
    }

    return {
      client_id: clientId,
      tax_year: taxYear,
      question_key: key,
      answer: formData.get(key) === "on" ? "yes" : "no",
    }
  })

  const { error } = await supabase.from("organizer_answers").upsert(payload as never, {
    onConflict: "client_id,tax_year,question_key",
  })

  if (error) return

  revalidatePath("/portal/organizer")
  revalidatePath("/portal/dashboard")
  redirect("/portal/organizer?saved=1")
}

