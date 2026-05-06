"use client"

import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { acceptUploadConsent } from "@/app/(portal)/portal/upload/actions"
import { UPLOAD_CONSENT_TEXT } from "@/app/(portal)/portal/upload/consent-copy"
import { Loader2 } from "lucide-react"

export function UploadConsentGate({
  initialAccepted,
  children,
}: {
  initialAccepted: boolean
  children: ReactNode
}) {
  const router = useRouter()
  const [accepted, setAccepted] = useState(initialAccepted)
  const [checked, setChecked] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onAccept() {
    if (!checked) return
    setSubmitting(true)
    setError(null)
    const result = await acceptUploadConsent()
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error ?? "Could not save consent")
      return
    }
    setAccepted(true)
    router.refresh()
  }

  if (accepted) {
    return <>{children}</>
  }

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border border-navy/15 bg-white p-6 shadow-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-title"
      >
        <h2 id="consent-title" className="text-lg font-semibold text-navy">
          Consent before upload
        </h2>
        <p className="mt-2 text-xs text-muted-foreground">
          Please read and accept the following before uploading tax or financial documents.
        </p>
        <div className="mt-4 max-h-48 overflow-y-auto rounded-lg border bg-muted/30 p-4 text-xs text-foreground/90 whitespace-pre-wrap">
          {UPLOAD_CONSENT_TEXT}
        </div>
        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-1 rounded border-border"
          />
          <span>I have read and agree to the above.</span>
        </label>
        {error ? <p className="mt-2 text-xs text-destructive">{error}</p> : null}
        <button
          type="button"
          disabled={!checked || submitting}
          onClick={() => void onAccept()}
          className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-gold px-5 text-sm font-semibold text-white hover:bg-gold/90 disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
            </>
          ) : (
            "Continue to upload"
          )}
        </button>
      </div>
    </div>
  )
}
