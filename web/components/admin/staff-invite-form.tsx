"use client"

import { useState, useTransition } from "react"
import { UserPlus } from "lucide-react"
import {
  sendStaffPortalInvite,
  type SendStaffInviteResult,
} from "@/app/(admin)/console/[staffSegment]/admin/access-invites/actions"

export function StaffInviteForm() {
  const [result, setResult] = useState<SendStaffInviteResult | null>(null)
  const [pending, startTransition] = useTransition()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setResult(null)
    const form = e.currentTarget
    const fd = new FormData(form)
    startTransition(async () => {
      const res = await sendStaffPortalInvite(fd)
      setResult(res)
      if (res.ok) form.reset()
    })
  }

  return (
    <div>
      <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs sm:col-span-2">
          <span className="font-medium text-slate-700">Full name</span>
          <input
            name="fullName"
            type="text"
            required
            autoComplete="off"
            placeholder="Jane Preparer"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
          />
        </label>
        <label className="space-y-1 text-xs sm:col-span-2">
          <span className="font-medium text-slate-700">Work email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            inputMode="email"
            placeholder="preparer@ricksaccounting.com"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-700">Access level</span>
          <select
            name="role"
            defaultValue="staff"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#A98A5A]/50"
          >
            <option value="staff">Staff (preparer)</option>
            <option value="admin">Admin (full console)</option>
          </select>
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1B3D72] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#122B54] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {pending ? "Sending…" : "Send staff invite"}
          </button>
        </div>
      </form>

      {result && !result.ok ? (
        <p className="mt-3 text-sm text-rose-700">{result.error}</p>
      ) : null}
      {result && result.ok ? (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Staff invite sent to <span className="font-semibold">{result.email}</span>. They will receive an email to
          set a password and access the staff console.
        </p>
      ) : null}
    </div>
  )
}
