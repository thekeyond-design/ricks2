import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { getStaffAccessRole } from "@/lib/staff-access"
import { redirect } from "next/navigation"
import { AdminPageHeader } from "@/components/admin/admin-page-shell"
import { SendInviteForm } from "./send-invite-form"
import { StaffInviteForm } from "@/components/admin/staff-invite-form"
import { AccessRequestQueue } from "@/components/admin/access-request-queue"
import { Mail, Shield, Inbox } from "lucide-react"
import type { ExistingCustomerAccessRequest, ExistingCustomerInvite } from "@/types/database"

export const metadata = { title: "Portal invites | Staff" }

export default async function AccessInvitesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const access = await getStaffAccessRole(supabase, user)
  if (!access) redirect("/portal/dashboard")
  const isAdmin = access === "admin"

  let invites: ExistingCustomerInvite[] = []
  let accessRequests: ExistingCustomerAccessRequest[] = []

  try {
    const admin = createAdminClient()
    const [invitesRes, requestsRes] = await Promise.all([
      admin
        .from("existing_customer_invites")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60),
      admin
        .from("existing_customer_access_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(80),
    ])
    invites = (invitesRes.data ?? []) as ExistingCustomerInvite[]
    accessRequests = (requestsRes.data ?? []) as ExistingCustomerAccessRequest[]
  } catch {
    invites = []
    accessRequests = []
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Portal access & invites"
        description="Review existing-client access requests, approve or deny them, then send a one-time signup link when ready."
        badge="Access"
        icon={Mail}
      />

      <section className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-900">
            <Inbox className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-slate-900">Access request queue</h2>
            <p className="mt-1 text-xs text-slate-500">
              Clients submit their email from the public existing-client page. Approve after verifying their file, then
              click <strong>Send portal invite</strong> to email the secure signup link (or copy/share it).
            </p>
            <div className="mt-4">
              <AccessRequestQueue requests={accessRequests} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <h2 className="text-sm font-semibold text-slate-900">Manual invite (skip queue)</h2>
        <p className="mt-1 text-xs text-slate-500">
          Use when you already verified the client and want to send a link directly without a formal request.
        </p>
        <SendInviteForm />
      </section>

      {isAdmin ? (
        <section className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1B3D72]/10 text-[#1B3D72]">
              <Shield className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Invite staff member</h2>
              <p className="mt-1 text-xs text-slate-500">
                Admin only. Sends a Supabase invite email so they can set a password and access the staff console.
              </p>
            </div>
          </div>
          <StaffInviteForm />
        </section>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-[#F3F4F6] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
        <div className="border-b border-[#F3F4F6] px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Recent invites</h2>
          <p className="text-xs text-slate-500">Hashed tokens only — full link is sent by email or copied after creation.</p>
        </div>
        <div className="max-h-[480px] overflow-auto">
          {invites.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">No invites yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-[#F3F4F6] bg-slate-50/90">
                <tr>
                  <th className="px-4 py-2 font-medium text-slate-500">Email</th>
                  <th className="px-4 py-2 font-medium text-slate-500">Created</th>
                  <th className="px-4 py-2 font-medium text-slate-500">Expires</th>
                  <th className="px-4 py-2 font-medium text-slate-500">Status</th>
                  <th className="px-4 py-2 font-medium text-slate-500">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {invites.map((inv) => {
                  const used = !!inv.used_at
                  const expired = !used && new Date(inv.expires_at) < new Date()
                  const status = used ? "Used" : expired ? "Expired" : "Pending"
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2 font-mono text-slate-800">{inv.email_normalized}</td>
                      <td className="px-4 py-2 tabular-nums text-slate-600">
                        {new Date(inv.created_at).toLocaleDateString("en-US")}
                      </td>
                      <td className="px-4 py-2 tabular-nums text-slate-600">
                        {new Date(inv.expires_at).toLocaleDateString("en-US")}
                      </td>
                      <td className="px-4 py-2 text-slate-700">{status}</td>
                      <td className="max-w-[200px] truncate px-4 py-2 text-slate-500" title={inv.note ?? undefined}>
                        {inv.note ?? "—"}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}
