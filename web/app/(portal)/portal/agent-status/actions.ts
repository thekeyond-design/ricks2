"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

function parseTaxYear(value: string): number {
  const parsed = Number.parseInt(value, 10)
  if (Number.isFinite(parsed) && parsed >= 2000 && parsed <= 2100) return parsed
  return new Date().getFullYear() - 1
}

export async function saveAgentClarification(formData: FormData) {
  const runId = (formData.get("run_id") as string | null)?.trim() ?? ""
  const questionKey = (formData.get("question_key") as string | null)?.trim() ?? ""
  const answer = (formData.get("answer") as string | null)?.trim() ?? ""
  const taxYear = parseTaxYear((formData.get("tax_year") as string | null) ?? "")

  if (!runId || !questionKey || answer.length < 2) return
  if (!questionKey.startsWith(`agent_clarification:${runId}:`)) return
  if (answer.length > 2000) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { data: clientRow } = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle()
  const clientId = (clientRow as { id: string } | null)?.id
  if (!clientId) return

  const { data: run } = await supabase
    .from("agent_runs")
    .select("id")
    .eq("id", runId)
    .eq("client_id", clientId)
    .eq("status", "approved")
    .maybeSingle()
  if (!run) return

  const { error } = await supabase.from("organizer_answers").upsert(
    [
      {
        client_id: clientId,
        tax_year: taxYear,
        question_key: questionKey,
        answer,
      },
    ] as never,
    { onConflict: "client_id,tax_year,question_key" }
  )
  if (error) return

  revalidatePath("/portal/agent-status")
  revalidatePath("/portal/status")
  revalidatePath("/portal/dashboard")
}
