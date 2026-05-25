import { redirect } from "next/navigation"
import { staffAdminPage } from "@/lib/staff-console-path"

export default function DeploymentsAliasPage() {
  redirect(staffAdminPage("/agents"))
}
