"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getStaffAdminBasePath, staffSignInUrl } from "@/lib/staff-console-path"
import type { ServiceType } from "@/types/database"

const SERVICE_TYPES: ServiceType[] = [
  "individual_tax",
  "business_tax",
  "bookkeeping",
  "payroll",
  "advisory",
  "prior_year",
  "irs_notice",
]

export async function createTaxReturn(formData: FormData) {
  const adminBase = getStaffAdminBasePath()
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const taxYearRaw = (formData.get("taxYear") as string | null)?.trim() ?? ""
  const serviceTypeRaw = (formData.get("serviceType") as string | null)?.trim() ?? ""

  if (!clientId || !taxYearRaw || !serviceTypeRaw) {
    if (clientId) redirect(`${adminBase}/clients/${clientId}?returnError=missing`)
    redirect(`${adminBase}/clients`)
  }

  const taxYear = Number.parseInt(taxYearRaw, 10)
  if (!Number.isFinite(taxYear) || taxYear < 2000 || taxYear > 2100) {
    redirect(`${adminBase}/clients/${clientId}?returnError=year`)
  }

  if (!SERVICE_TYPES.includes(serviceTypeRaw as ServiceType)) {
    redirect(`${adminBase}/clients/${clientId}?returnError=service`)
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(staffSignInUrl(`${adminBase}/clients/${clientId}`))

  const { error } = await supabase.from("tax_returns").insert({
    client_id: clientId,
    tax_year: taxYear,
    service_type: serviceTypeRaw as ServiceType,
    status: "received",
    assigned_staff_id: user.id,
  } as never)

  if (error) {
    if (error.code === "23505") {
      redirect(`${adminBase}/clients/${clientId}?returnError=duplicate`)
    }
    redirect(`${adminBase}/clients/${clientId}?returnError=unknown`)
  }

  revalidatePath(`${adminBase}/dashboard`)
  revalidatePath(`${adminBase}/clients`)
  revalidatePath(`${adminBase}/clients/${clientId}`)
  redirect(`${adminBase}/clients/${clientId}?returnCreated=1`)
}
