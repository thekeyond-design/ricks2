import type { SupabaseClient } from "@supabase/supabase-js"

export async function getIntakeSnapshot(
  supabase: SupabaseClient,
  clientId: string,
  taxReturnId: string | null
): Promise<{
  documentCount: number
  linkedReturnStatus: string | null
  linkedTaxYear: number | null
}> {
  const [docsCountRes, returnRes] = await Promise.all([
    supabase.from("documents").select("id", { count: "exact", head: true }).eq("client_id", clientId),
    taxReturnId
      ? supabase
          .from("tax_returns")
          .select("status, tax_year")
          .eq("id", taxReturnId)
          .eq("client_id", clientId)
          .maybeSingle()
      : Promise.resolve({ data: null as { status: string; tax_year: number } | null }),
  ])

  const ret = returnRes.data
  return {
    documentCount: docsCountRes.count ?? 0,
    linkedReturnStatus: ret?.status ?? null,
    linkedTaxYear: ret?.tax_year ?? null,
  }
}
