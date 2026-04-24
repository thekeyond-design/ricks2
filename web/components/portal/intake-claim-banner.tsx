"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { claimIntakeSnapshot } from "@/app/(portal)/intake-actions"

export function IntakeClaimBanner() {
  const router = useRouter()
  const [pending, setPending] = useState<{ id: string; linkToken: string } | null>(null)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [isPending, start] = useTransition()

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ricks_intake_pending")
      if (!raw) return
      const parsed = JSON.parse(raw) as { id?: string; linkToken?: string }
      if (parsed.id && parsed.linkToken) setPending({ id: parsed.id, linkToken: parsed.linkToken })
    } catch {
      /* ignore */
    }
  }, [])

  function onClaim() {
    if (!pending) return
    setErr(null)
    start(async () => {
      const res = await claimIntakeSnapshot(pending.id, pending.linkToken)
      if (!res.ok) {
        setErr(res.error === "not_claimed" ? "This draft was already linked or the link expired." : res.error)
        return
      }
      try {
        localStorage.removeItem("ricks_intake_pending")
      } catch {
        /* ignore */
      }
      setDone(true)
      setPending(null)
      router.refresh()
    })
  }

  if (done) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        Your discovery checklist is now linked to your portal file. Staff can see it on their side.
      </div>
    )
  }

  if (!pending) return null

  return (
    <div className="rounded-xl border border-gold/40 bg-gold-pale px-4 py-3 text-sm text-navy">
      <p className="font-medium">Link your saved checklist to this account?</p>
      <p className="mt-1 text-xs text-navy/80">
        You started the &quot;Sound familiar&quot; flow before signing in. One click attaches it to your client record.
      </p>
      {err ? <p className="mt-2 text-xs text-red-700">{err}</p> : null}
      <button
        type="button"
        disabled={isPending}
        onClick={onClaim}
        className="mt-3 inline-flex h-9 items-center rounded-lg bg-navy px-4 text-xs font-semibold text-white hover:bg-navy/90 disabled:opacity-60"
      >
        {isPending ? "Linking…" : "Link checklist to my file"}
      </button>
    </div>
  )
}
