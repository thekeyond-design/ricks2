"use client"

import { useState, useTransition } from "react"
import { Send } from "lucide-react"
import { sendExistingCustomerPortalInvite, type SendInviteResult } from "./actions"

export function SendInviteForm() {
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
      if (res.ok) {
        form.reset()
      }
    })
  }

  return (
    <div>
      <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs sm:col-span-2">
          <span className="font-medium text-slate-700">Client email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            placeholder="client@example.com"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
          />
        </label>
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
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1B3D72] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#122B54] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {pending ? "Sending…" : "Send invite email"}
          </button>
        </div>
      </form>

      {result && !result.ok ? (
        <p className="mt-3 text-sm text-rose-700">{result.error}</p>
      ) : null}
      {result && result.ok && result.manualUrl ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          <p className="font-medium">Email may not be configured — send this link securely to the client:</p>
          <p className="mt-1 break-all font-mono text-[11px]">{result.manualUrl}</p>
        </div>
      ) : null}
      {result && result.ok && !result.manualUrl ? (
        <p className="mt-3 text-sm text-emerald-800">Invite sent. Check Recent invites for status.</p>
      ) : null}
    </div>
  )
}
