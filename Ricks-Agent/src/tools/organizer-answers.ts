import type { SupabaseClient } from "@supabase/supabase-js"

export async function listOrganizerAnswers(
  supabase: SupabaseClient,
  clientId: string,
  taxYear: number
): Promise<{ question_key: string; answer: string }[]> {
  const { data, error } = await supabase
    .from("organizer_answers")
    .select("question_key, answer")
    .eq("client_id", clientId)
    .eq("tax_year", taxYear)

  if (error) throw new Error(error.message)
  return (data ?? []) as { question_key: string; answer: string }[]
}
