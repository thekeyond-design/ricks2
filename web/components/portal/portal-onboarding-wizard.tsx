"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, CheckCircle2 } from "lucide-react"
import { completePortalOnboarding } from "@/app/(portal)/portal/dashboard/actions"

type Props = {
  defaultNeedsBookkeeping?: boolean | null
  defaultUsesQuickbooks?: boolean | null
}

export function PortalOnboardingWizard({
  defaultNeedsBookkeeping = null,
  defaultUsesQuickbooks = null,
}: Props) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [needsBookkeeping, setNeedsBookkeeping] = useState<"yes" | "no" | null>(
    defaultNeedsBookkeeping === null ? null : defaultNeedsBookkeeping ? "yes" : "no"
  )
  const [usesQuickbooks, setUsesQuickbooks] = useState<"yes" | "no" | null>(
    defaultUsesQuickbooks === null ? null : defaultUsesQuickbooks ? "yes" : "no"
  )
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const summary = useMemo(() => {
    if (needsBookkeeping === "no") {
      return "No monthly bookkeeping needed right now. Your account remains in Full Agent mode."
    }
    if (usesQuickbooks === "yes") {
      return "You use QuickBooks Online. We will tag your folder as QuickBooks Partner mode."
    }
    if (usesQuickbooks === "no") {
      return "You do not use QuickBooks Online. We will tag your folder as Full Agent mode."
    }
    return ""
  }, [needsBookkeeping, usesQuickbooks])

  function submit() {
    if (!needsBookkeeping) {
      setError("Please choose whether you need bookkeeping support.")
      return
    }
    if (needsBookkeeping === "yes" && !usesQuickbooks) {
      setError("Please choose whether you already use QuickBooks Online.")
      return
    }
    setError(null)

    const fd = new FormData()
    fd.set("needsBookkeeping", needsBookkeeping)
    if (needsBookkeeping === "yes" && usesQuickbooks) {
      fd.set("usesQuickbooks", usesQuickbooks)
    }

    startTransition(async () => {
      const result = await completePortalOnboarding(fd)
      if ("error" in result) {
        setError(result.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <section className="rounded-2xl border-2 border-gold/40 bg-gradient-to-br from-gold-pale/70 to-white p-5 shadow-sm md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-navy/80">New Client Onboarding</p>
          <h2 className="mt-1 text-lg font-bold text-navy">Let&apos;s personalize your workspace</h2>
        </div>
        <p className="rounded-full border border-navy/15 bg-white/80 px-3 py-1 text-xs font-medium text-navy">
          Step {step} of 3
        </p>
      </div>

      <div className="mt-4 min-h-[160px] rounded-xl border border-border/70 bg-white p-4 transition-all duration-300">
        {step === 1 ? (
          <div className="animate-in fade-in-50 duration-300">
            <p className="text-sm text-foreground/80">
              This quick walkthrough sets your portal experience and the bookkeeping mode our team and
              co-pilot agents use.
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-foreground/80">
              <li>You can finish this in under a minute.</li>
              <li>We only ask what affects your workflow.</li>
              <li>You can update this later from your advisor.</li>
            </ul>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="animate-in fade-in-50 duration-300">
            <p className="text-sm font-semibold text-foreground">
              Will you need monthly bookkeeping support from Rick&apos;s team?
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setNeedsBookkeeping("yes")}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  needsBookkeeping === "yes"
                    ? "border-navy bg-navy/5 text-navy"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                Yes, I need bookkeeping help
              </button>
              <button
                type="button"
                onClick={() => setNeedsBookkeeping("no")}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  needsBookkeeping === "no"
                    ? "border-navy bg-navy/5 text-navy"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                No, not at this time
              </button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="animate-in fade-in-50 duration-300">
            {needsBookkeeping === "yes" ? (
              <>
                <p className="text-sm font-semibold text-foreground">
                  Do you already use QuickBooks Online (QBO)?
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setUsesQuickbooks("yes")}
                    className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                      usesQuickbooks === "yes"
                        ? "border-navy bg-navy/5 text-navy"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    Yes, we already use QBO
                  </button>
                  <button
                    type="button"
                    onClick={() => setUsesQuickbooks("no")}
                    className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                      usesQuickbooks === "no"
                        ? "border-navy bg-navy/5 text-navy"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    No, we do not use QBO
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                <p className="font-medium">No bookkeeping selected.</p>
                <p className="mt-1">Perfect — we will skip bookkeeping setup and continue with your tax flow.</p>
              </div>
            )}

            {summary ? (
              <p className="mt-4 inline-flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm text-foreground/85">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {summary}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-muted/60"
            disabled={isPending}
          >
            Back
          </button>
        ) : null}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => {
              if (step === 2 && !needsBookkeeping) {
                setError("Please choose yes or no before continuing.")
                return
              }
              setError(null)
              setStep((s) => (s === 1 ? 2 : 3))
            }}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark"
          >
            Continue <ArrowRight className="ml-1 h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={isPending}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90 disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Finish onboarding"}
          </button>
        )}
      </div>
    </section>
  )
}
