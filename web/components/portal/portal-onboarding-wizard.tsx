"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, CheckCircle2 } from "lucide-react"
import { completePortalOnboarding } from "@/app/(portal)/portal/dashboard/actions"

type Props = {
  defaultPrimaryState?: string | null
  defaultMultiStateFiler?: boolean | null
  defaultMovedThisYear?: boolean | null
  defaultFilingStates?: string[] | null
  defaultNeedsBookkeeping?: boolean | null
  defaultUsesQuickbooks?: boolean | null
}

export function PortalOnboardingWizard({
  defaultPrimaryState = "NC",
  defaultMultiStateFiler = null,
  defaultMovedThisYear = null,
  defaultFilingStates = null,
  defaultNeedsBookkeeping = null,
  defaultUsesQuickbooks = null,
}: Props) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [primaryState, setPrimaryState] = useState((defaultPrimaryState ?? "NC").toUpperCase())
  const [multiStateFiler, setMultiStateFiler] = useState<"yes" | "no" | null>(
    defaultMultiStateFiler === null ? null : defaultMultiStateFiler ? "yes" : "no"
  )
  const [movedThisYear, setMovedThisYear] = useState<"yes" | "no" | null>(
    defaultMovedThisYear === null ? null : defaultMovedThisYear ? "yes" : "no"
  )
  const [filingStates, setFilingStates] = useState(
    (defaultFilingStates ?? []).filter((s) => s && s.toUpperCase() !== (defaultPrimaryState ?? "NC").toUpperCase()).join(", ")
  )
  const [needsBookkeeping, setNeedsBookkeeping] = useState<"yes" | "no" | null>(
    defaultNeedsBookkeeping === null ? null : defaultNeedsBookkeeping ? "yes" : "no"
  )
  const [usesQuickbooks, setUsesQuickbooks] = useState<"yes" | "no" | null>(
    defaultUsesQuickbooks === null ? null : defaultUsesQuickbooks ? "yes" : "no"
  )
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const summary = useMemo(() => {
    const stateSummary =
      multiStateFiler === "yes"
        ? `Primary state: ${primaryState}. Additional filing states: ${filingStates.trim() || "none listed yet"}.`
        : `Primary state: ${primaryState}. Single-state filing.`
    const moveSummary =
      movedThisYear === "yes" ? "You reported a state move this year." : "No state move reported this year."
    const bookkeepingSummary =
      needsBookkeeping === "no"
        ? "No monthly bookkeeping needed right now. Your account remains in Full Agent mode."
        : usesQuickbooks === "yes"
          ? "You use QuickBooks Online. We will tag your folder as QuickBooks Partner mode."
          : usesQuickbooks === "no"
            ? "You do not use QuickBooks Online. We will tag your folder as Full Agent mode."
            : ""
    return [stateSummary, moveSummary, bookkeepingSummary].filter(Boolean).join(" ")
  }, [filingStates, movedThisYear, multiStateFiler, needsBookkeeping, primaryState, usesQuickbooks])

  function submit() {
    if (!primaryState || primaryState.trim().length < 2) {
      setError("Please select your primary state.")
      return
    }
    if (!multiStateFiler) {
      setError("Please choose whether you file in more than one state.")
      return
    }
    if (!movedThisYear) {
      setError("Please choose whether you moved states this year.")
      return
    }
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
    fd.set("primaryState", primaryState.toUpperCase())
    fd.set("multiStateFiler", multiStateFiler)
    fd.set("movedThisYear", movedThisYear)
    if (multiStateFiler === "yes") {
      fd.set("filingStates", filingStates)
    }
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
          Step {step} of 4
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
            <p className="text-sm font-semibold text-foreground">Where do you primarily file taxes?</p>
            <div className="mt-2 max-w-sm">
              <select
                value={primaryState}
                onChange={(e) => setPrimaryState(e.target.value)}
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
              >
                {[
                  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
                  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
                  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC",
                ].map((code) => (
                  <option key={code} value={code}>{code}</option>
                ))}
              </select>
            </div>
            <p className="mt-4 text-sm font-semibold text-foreground">Do you file in more than one state?</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMultiStateFiler("yes")}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  multiStateFiler === "yes"
                    ? "border-navy bg-navy/5 text-navy"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                Yes, multi-state filer
              </button>
              <button
                type="button"
                onClick={() => setMultiStateFiler("no")}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  multiStateFiler === "no"
                    ? "border-navy bg-navy/5 text-navy"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                No, one state
              </button>
            </div>
            {multiStateFiler === "yes" ? (
              <label className="mt-3 block text-xs text-muted-foreground">
                Additional filing states (comma-separated, e.g. NY, CA)
                <input
                  value={filingStates}
                  onChange={(e) => setFilingStates(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
                />
              </label>
            ) : null}
            <p className="mt-4 text-sm font-semibold text-foreground">Did you move states this tax year?</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMovedThisYear("yes")}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  movedThisYear === "yes"
                    ? "border-navy bg-navy/5 text-navy"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                Yes, I moved
              </button>
              <button
                type="button"
                onClick={() => setMovedThisYear("no")}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  movedThisYear === "no"
                    ? "border-navy bg-navy/5 text-navy"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                No, same state
              </button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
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

        {step === 4 ? (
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
            onClick={() => setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-muted/60"
            disabled={isPending}
          >
            Back
          </button>
        ) : null}

        {step < 4 ? (
          <button
            type="button"
            onClick={() => {
              if (step === 2 && (!multiStateFiler || !movedThisYear)) {
                setError("Please complete your location and filing details before continuing.")
                return
              }
              if (step === 3 && !needsBookkeeping) {
                setError("Please choose yes or no before continuing.")
                return
              }
              setError(null)
              setStep((s) => (s === 1 ? 2 : s === 2 ? 3 : 4))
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
