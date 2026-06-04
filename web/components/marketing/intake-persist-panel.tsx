"use client"

import { useEffect, useRef, useState } from "react"

const STORAGE_SENT = "ricks_intake_snapshot_sent_hash"

type Props = {
  situationKeys: string[]
  staffSummary: string
}

export function IntakePersistPanel({ situationKeys, staffSummary }: Props) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error" | "skipped">("idle")
  const [message, setMessage] = useState<string | null>(null)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    const hash = situationKeys.slice().sort().join("|")
    if (typeof window === "undefined") return
    if (sessionStorage.getItem(STORAGE_SENT) === hash) {
      setStatus("skipped")
      return
    }

    let cancelled = false
    async function run() {
      setStatus("saving")
      try {
        const res = await fetch("/api/intake-snapshot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            situation_keys: situationKeys,
            staff_summary: staffSummary,
            website: "",
          }),
        })
        const body = (await res.json()) as { id?: string; linkToken?: string; error?: string }
        if (!res.ok) {
          if (!cancelled) {
            setStatus("error")
            setMessage(body.error ?? "Could not save")
          }
          return
        }
        if (body.id && body.linkToken) {
          try {
            localStorage.setItem(
              "ricks_intake_pending",
              JSON.stringify({ id: body.id, linkToken: body.linkToken })
            )
          } catch {
            /* quota or private mode */
          }
          sessionStorage.setItem(STORAGE_SENT, hash)
        }
        if (!cancelled) {
          setStatus("saved")
          setMessage("Saved a draft for your account. After you sign in, open the client portal once to attach it to your file.")
        }
      } catch {
        if (!cancelled) {
          setStatus("error")
          setMessage("We could not save your checklist draft. You can continue to checkout — staff will confirm your selections after signup.")
        }
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [situationKeys, staffSummary])

  if (status === "idle" || status === "saving") {
    return (
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {status === "saving" ? "Saving a copy you can link after signup…" : null}
      </p>
    )
  }

  if (status === "skipped") return null

  if (status === "error") {
    return (
      <p className="text-xs text-amber-800 bg-amber-50 rounded-md px-3 py-2" role="status">
        {message}
      </p>
    )
  }

  return (
    <p className="text-xs text-emerald-800 bg-emerald-50 rounded-md px-3 py-2" role="status">
      {message}
    </p>
  )
}
