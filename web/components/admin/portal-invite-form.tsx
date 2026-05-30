"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Send } from "lucide-react"
import {
  sendExistingCustomerPortalInvite,
  type SendInviteResult,
} from "@/app/(admin)/console/[staffSegment]/admin/access-invites/actions"
import { InviteLinkActions } from "@/components/admin/invite-link-actions"
import { cn } from "@/lib/utils"

export function PortalInviteForm({
  compact = false,
  invitesPageHref,
}: {
  compact?: boolean
  /** Shown in compact mode so Rick can open full invite history. */
  invitesPageHref?: string
}) {
  const [result, setResult] = useState<SendInviteResult | null>(null)
  const [pending, startTransition] = useTransition()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setResult(null)
    const form = e.currentTarget
    const fd = new FormData(form)
    startTransition(async () => {
      const res = await sendExistingCustomerPortalInvite(fd)
      setResult(res)
      if (res.ok) form.reset()
    })
  }

  return (
    <div>
      <form
        onSubmit={onSubmit}
        className={cn(
          "grid gap-3",
          compact ? "sm:grid-cols-2" : "sm:grid-cols-2"
        )}
      >
        <label className={cn("space-y-1 text-xs", compact ? "sm:col-span-2" : "sm:col-span-2")}>
          <span className="font-medium text-slate-700">Client email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            inputMode="email"
            placeholder="client@example.com"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
          />
        </label>
        {!compact ? (
          <>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-700">Expires in (days)</span>
              <input
                name="expiresDays"
                type="number"
                min={1}
                max={90}
                defaultValue={14}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
              />
            </label>
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-medium text-slate-700">Internal note (optional)</span>
              <input
                name="note"
                type="text"
                placeholder="e.g. Smith 1040 — called 5/1"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
              />
            </label>
          </>
        ) : (
          <>
            <input type="hidden" name="expiresDays" value={14} />
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-medium text-slate-700">Note (optional)</span>
              <input
                name="note"
                type="text"
                placeholder="Client name or return year"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
              />
            </label>
          </>
        )}
        <div className={compact ? "sm:col-span-2" : "sm:col-span-2"}>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#122B54] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {pending ? "Creating invite…" : compact ? "Create portal invite" : "Send invite email"}
          </button>
        </div>
      </form>

      {result && !result.ok ? (
        <p className="mt-3 text-sm text-rose-700">{result.error}</p>
      ) : null}

      {result && result.ok ? (
        <div className="mt-4 space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-3 text-sm text-emerald-950">
          <p className="font-medium">
            {result.emailSent
              ? "Invite email sent. You can also copy or share the link below."
              : "Invite created. Copy or share this link with the client (same email required at signup)."}
          </p>
          <p className="break-all rounded-md border border-emerald-200/80 bg-white px-2 py-2 font-mono text-[11px] leading-relaxed text-slate-800">
            {result.signupUrl}
          </p>
          <InviteLinkActions url={result.signupUrl} />
        </div>
      ) : null}

      {compact && invitesPageHref ? (
        <p className="mt-3 text-center text-xs text-slate-500">
          <Link href={invitesPageHref} className="font-semibold text-[#1B3D72] hover:underline">
            View all invites →
          </Link>
        </p>
      ) : null}
    </div>
  )
}
