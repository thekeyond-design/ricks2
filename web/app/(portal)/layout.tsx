import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { PortalSidebar } from "@/components/portal/portal-sidebar"
import { PortalMessageRealtime } from "@/components/portal/portal-message-realtime"
import { staffAdminPage } from "@/lib/staff-console-path"
import { getStaffAccessRole } from "@/lib/staff-access"

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const staffAccess = await getStaffAccessRole(supabase, user)
  const isStaffOrAdmin = staffAccess !== null

  let staffConsoleHref: string | undefined
  if (isStaffOrAdmin) {
    try {
      staffConsoleHref = staffAdminPage("/dashboard")
    } catch {
      staffConsoleHref = undefined
    }
  }

  const { data: clientRow } = await supabase.from("clients").select("id").eq("profile_id", user.id).maybeSingle()
  const clientId = (clientRow as { id: string } | null)?.id ?? null

  return (
    <div className="flex min-h-screen bg-[radial-gradient(ellipse_100%_40%_at_50%_0%,rgba(27,61,114,0.06),transparent)]">
      <PortalSidebar user={user} staffConsoleHref={staffConsoleHref} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-56">
        {clientId ? <PortalMessageRealtime clientId={clientId} /> : null}
        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
