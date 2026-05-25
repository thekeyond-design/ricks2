import { redirect } from "next/navigation"
import { staffAdminPage } from "@/lib/staff-console-path"

export default function AgentDeploymentsAliasPage() {
  redirect(staffAdminPage("/agents"))
}
