import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AdminNav } from "@/components/admin/admin-nav"
import { AdminActivityRealtime } from "@/components/admin/admin-activity-realtime"
import { StaffCommandMenu } from "@/components/admin/staff-command-menu"
import { getStaffConsoleSegment, staffAdminPage, staffSignInUrl } from "@/lib/staff-console-path"
import { getStaffAccessRole } from "@/lib/staff-access"

export default async function StaffAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ staffSegment: string }>
}) {
  const { staffSegment } = await params
  let expected: string
  try {
    expected = getStaffConsoleSegment()
  } catch {
    notFound()
  }
  if (staffSegment !== expected) {
    notFound()
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(staffSignInUrl(staffAdminPage("/dashboard")))
  }

  const access = await getStaffAccessRole(supabase, user)
  if (!access) {
    redirect("/portal/dashboard")
  }

  return (
    <div className="flex min-h-screen bg-[#FAFAFA]">
      <AdminNav user={user} />
      <main className="relative min-w-0 flex-1 bg-[#FAFAFA] p-6 md:p-8">
        <AdminActivityRealtime />
        <div className="mx-auto max-w-6xl space-y-1">
          <div className="mb-4 flex justify-end">
            <StaffCommandMenu />
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
