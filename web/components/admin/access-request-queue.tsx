"use client"

import { useState, useTransition } from "react"
import {
  reviewAccessRequest,
  sendInviteForAccessRequest,
  type SendInviteResult,
} from "@/app/(admin)/console/[staffSegment]/admin/access-invites/actions"
import { InviteLinkActions } from "@/components/admin/invite-link-actions"
import type { ExistingCustomerAccessRequest } from "@/types/database"

const STATUS_LABELS: Record<ExistingCustomerAccessRequest["status"], string> = {
  pending: "Pending review",
  approved: "Approved — send invite",
  denied: "Denied",
  invited: "Invite sent",
}

function statusTone(status: ExistingCustomerAccessRequest["status"]) {
  if (status === "pending") return "bg-amber-100 text-amber-900"
  if (status === "approved") return "bg-sky-100 text-sky-900"
  if (status === "invited") return "bg-emerald-100 text-emerald-900"
  return "bg-slate-100 text-slate-700"
}

export function AccessRequestQueue({ requests }: { requests: ExistingCustomerAccessRequest[] }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [lastInvite, setLastInvite] = useState<SendInviteResult | null>(null)
  const [denyingId, setDenyingId] = useState<string | null>(null)
  const [denyReason, setDenyReason] = useState("")

  function runReview(requestId: string, decision: "approve" | "deny", denialReason?: string) {
    setError(null)
    setLastInvite(null)
    const fd = new FormData()
    fd.set("requestId", requestId)
    fd.set("decision", decision)
    if (denialReason) fd.set("denialReason", denialReason)
    startTransition(async () => {
      const res = await reviewAccessRequest(fd)
      if (!res.ok) setError(res.error)
    })
  }

  function runSendInvite(requestId: string) {
    setError(null)
    setLastInvite(null)
    const fd = new FormData()
    fd.set("requestId", requestId)
    startTransition(async () => {
      const res = await sendInviteForAccessRequest(fd)
      if (!res.ok) setError(res.error)
      else setLastInvite(res)
    })
  }

  const pendingCount = requests.filter((r) => r.status === "pending").length
  const approvedCount = requests.filter((r) => r.status === "approved").length

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-amber-100 px-2 py-1 font-semibold text-amber-900">
          Pending: {pendingCount}
        </span>
        <span className="rounded-full bg-sky-100 px-2 py-1 font-semibold text-sky-900">
          Ready to send: {approvedCount}
        </span>
      </div>

      {error ? <p className="text-sm text-rose-700">{error}</p> : null}

      {lastInvite && lastInvite.ok ? (
        <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-950">
          <p className="font-medium">
            {lastInvite.emailSent
              ? "Invite email sent. Copy or share the link below if needed."
              : "Invite created. Copy or share this link with the client."}
          </p>
          <p className="break-all rounded-md border border-emerald-200/80 bg-white px-2 py-2 font-mono text-[11px] text-slate-800">
            {lastInvite.signupUrl}
          </p>
          <InviteLinkActions url={lastInvite.signupUrl} />
        </div>
      ) : null}

      {requests.length === 0 ? (
        <p className="px-2 py-6 text-center text-sm text-slate-500">No access requests yet.</p>
      ) : (
        <div className="divide-y rounded-lg border border-slate-200">
          {requests.map((req) => (
            <div key={req.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-medium text-slate-900">{req.email_normalized}</p>
                  {req.full_name ? <p className="text-xs text-slate-600">{req.full_name}</p> : null}
                  {req.client_note ? (
                    <p className="mt-1 text-xs text-slate-500">&ldquo;{req.client_note}&rdquo;</p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-slate-400">
                    Requested {new Date(req.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusTone(req.status)}`}>
                  {STATUS_LABELS[req.status]}
                </span>
              </div>

              {req.status === "denied" && req.denial_reason ? (
                <p className="text-xs text-slate-500">Reason: {req.denial_reason}</p>
              ) : null}

              {req.status === "pending" ? (
                denyingId === req.id ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <label className="min-w-0 flex-1 space-y-1 text-xs">
                      <span className="font-medium text-slate-600">Denial note (internal)</span>
                      <input
                        value={denyReason}
                        onChange={(e) => setDenyReason(e.target.value)}
                        placeholder="Not in client files"
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          runReview(req.id, "deny", denyReason)
                          setDenyingId(null)
                          setDenyReason("")
                        }}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100 disabled:opacity-60"
                      >
                        Confirm deny
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDenyingId(null)
                          setDenyReason("")
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => runReview(req.id, "approve")}
                      className="rounded-lg bg-[#1B3D72] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#122B54] disabled:opacity-60"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setDenyingId(req.id)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      Deny
                    </button>
                  </div>
                )
              ) : null}

              {req.status === "approved" ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => runSendInvite(req.id)}
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  Send portal invite
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
