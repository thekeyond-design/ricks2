import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { PortalNav } from "@/components/portal/portal-nav"
import { PortalMessageRealtime } from "@/components/portal/portal-message-realtime"
import { staffAdminPage } from "@/lib/staff-console-path"

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: profileRow } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  const profileRole = ((profileRow as { role: string } | null)?.role ?? "").trim().toLowerCase()
  const isStaffOrAdmin = profileRole === "staff" || profileRole === "admin"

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
    <div className="flex min-h-screen flex-col bg-[radial-gradient(ellipse_100%_40%_at_50%_0%,rgba(27,61,114,0.06),transparent)]">
      <PortalNav user={user} staffConsoleHref={staffConsoleHref} />
      {clientId ? <PortalMessageRealtime clientId={clientId} /> : null}
      <main className="flex-1 px-4 py-8">
        <div className="container mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  )
}
