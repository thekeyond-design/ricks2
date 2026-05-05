"use client"

import { useState } from "react"
import Link from "next/link"
import { DISCOVERY_SITUATIONS } from "@/lib/discovery-rundown"

const thresholds = [
  { min: 1, max: 2, message: "Great — this looks straightforward and we can keep things simple." },
  { min: 3, max: 5, message: "Thanks, this gives us a clear picture and helps us prepare smoothly." },
  { min: 6, max: 8, message: "You have a few moving parts — we’ll guide this carefully step by step." },
  { min: 9, max: 10, message: "This is more complex, so a quick strategy call may help before filing." },
]

function getMessage(count: number): string {
  if (count === 0) return ""
  const t = thresholds.find((t) => count >= t.min && count <= t.max)
  return t?.message ?? ""
}

function buildPlanHref(keys: Set<string>) {
  const sorted = [...keys].sort().join(",")
  return `/get-started/plan?s=${encodeURIComponent(sorted)}`
}

type DiscoverySectionProps = {
  ctaHref?: string
  ctaLabel?: string
}

export function DiscoverySection({ ctaHref = "/get-started", ctaLabel = "Start my return" }: DiscoverySectionProps) {
  const [checked, setChecked] = useState<Set<string>>(new Set())

  function toggle(key: string) {
    setChecked((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const count = checked.size
  const message = getMessage(count)
  const planHref = buildPlanHref(checked)

  return (
    <section id="discovery" className="py-20 bg-background scroll-mt-24">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid gap-12 lg:grid-cols-[1fr_380px] items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gold mb-3">Sound Familiar?</p>
            <h2 className="font-display text-4xl sm:text-5xl text-navy leading-tight mb-4">
              Did any of these happen<br />
              <em>last year?</em>
            </h2>
            <p className="text-foreground/60 text-lg leading-relaxed mb-10">
              Check anything that applies to you. We use this to build a personalized checklist and a smoother first
              appointment.
            </p>

            <div className="space-y-3">
              {DISCOVERY_SITUATIONS.map((s) => {
                const isChecked = checked.has(s.key)
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => toggle(s.key)}
                    aria-pressed={isChecked}
                    className={`w-full flex items-center gap-4 rounded-xl border px-5 py-4 text-left text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1
                      ${
                        isChecked
                          ? "border-gold/50 bg-gold-pale text-navy shadow-sm"
                          : "border-border bg-white text-foreground/70 hover:border-gold/30 hover:bg-gold-pale/40"
                      }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors duration-150
                      ${isChecked ? "border-gold bg-gold text-white" : "border-border"}`}
                    >
                      {isChecked && (
                        <svg viewBox="0 0 12 10" fill="none" className="w-3 h-3">
                          <path
                            d="M1 5l3.5 3.5L11 1"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                    {s.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="lg:sticky lg:top-24">
            <div
              className={`rounded-2xl border-2 transition-all duration-300 overflow-hidden
              ${count > 0 ? "border-gold/40 shadow-lg" : "border-border"}`}
            >
              <div className={`p-6 transition-colors duration-300 ${count > 0 ? "bg-navy" : "bg-muted/40"}`}>
                <div className="flex items-baseline gap-3 mb-1">
                  <span
                    className={`font-display text-6xl transition-colors duration-300 ${count > 0 ? "text-gold" : "text-muted-foreground"}`}
                  >
                    {count}
                  </span>
                  <span className={`text-sm font-medium ${count > 0 ? "text-white/70" : "text-muted-foreground"}`}>
                    situation{count !== 1 ? "s" : ""} selected
                  </span>
                </div>
                {count === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Check any situations above that applied to your last tax year.
                  </p>
                )}
                {count > 0 && <p className="text-sm text-white/80 leading-relaxed mt-1">{message}</p>}
              </div>

              <div className="bg-white p-6">
                {count === 0 ? (
                  <div className="space-y-3 text-sm text-foreground/60">
                    <p>✓ We’ll tailor your checklist for you</p>
                    <p>✓ You can skip anything that doesn’t apply</p>
                    <p>✓ We review everything again with you if needed</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-foreground/70">
                      You’ll get a personalized checklist and a short summary we can use to prepare your file faster.
                    </p>
                    <Link
                      href={planHref}
                      className="block w-full rounded-md bg-gold py-3 text-center text-sm font-semibold text-white hover:bg-gold-light transition-colors"
                    >
                      View my checklist →
                    </Link>
                    <Link
                      href={ctaHref}
                      className="block w-full rounded-md border-2 border-navy py-3 text-center text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
                    >
                      {ctaLabel}
                    </Link>
                    <Link
                      href="/contact#schedule"
                      className="block w-full rounded-md border border-border py-3 text-center text-sm font-semibold text-foreground hover:border-gold hover:text-gold transition-colors"
                    >
                      Talk to someone first
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {count === 0 && (
              <p className="mt-4 text-center text-xs text-muted-foreground px-4">
                This is the same checklist we use in client calls. Take your time — there are no wrong answers.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
