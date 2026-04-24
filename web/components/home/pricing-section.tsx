import Link from "next/link"
import { Check, AlertTriangle } from "lucide-react"
import { PricingPositioning } from "@/components/home/pricing-positioning"

const corePricing = [
  {
    title: "Individual tax returns",
    range: "Most clients: $400 – $1,200+",
    note: "Simple W-2 returns start lower; complex returns are priced based on your situation.",
  },
  {
    title: "Business tax returns",
    range: "Starting at $1,200+",
    note: "S-corps, partnerships, and multi-entity businesses are priced based on complexity.",
  },
  {
    title: "Monthly bookkeeping",
    range: "Starting at $300/month",
    note: "Custom pricing based on transaction volume and business size.",
  },
  {
    title: "Payroll services",
    range: "Starting at $75/month + per employee",
    note: "Structured to match your headcount and filing needs.",
  },
] as const

const valuePoints = [
  "Accuracy and compliance",
  "Strategic tax savings",
  "Year-round support",
  "Secure, paperless systems",
  "A team that knows your situation year after year",
] as const

const plans = [
  {
    name: "Essential plan",
    audience: "For individuals who want a simple, stress-free tax season",
    price: "Starting at $300/month",
    items: ["Annual tax return", "Secure portal access", "Basic support"],
  },
  {
    name: "Growth plan",
    audience: "For business owners who want clean books and fewer surprises",
    price: "Starting at $600/month",
    items: ["Tax return included", "Monthly bookkeeping", "Quarterly check-ins"],
  },
  {
    name: "Advisory plan",
    audience: "For clients who want proactive tax strategy and financial clarity",
    price: "Custom pricing",
    items: ["Everything in Growth", "Tax planning & strategy", "Priority support"],
  },
] as const

const pricingNotes = [
  "Pricing increases with complexity (multiple income sources, businesses, rentals, and similar factors).",
  "Prior-year or unfiled returns are quoted separately.",
  "Disorganized or incomplete records may require additional cleanup fees.",
  "Rush services may be subject to expedited pricing.",
] as const

type PricingSectionProps = {
  /** Use on /pricing when the page header already introduces the topic */
  omitIntro?: boolean
  variant?: "full" | "homepage"
  id?: string
}

export function PricingSection({ omitIntro = false, variant = "full", id = "pricing" }: PricingSectionProps) {
  const isHomepage = variant === "homepage"

  return (
    <section
      id={id}
      className={`scroll-mt-24 border-y border-border bg-muted/25 ${isHomepage ? "py-12 md:py-14" : "py-16 md:py-20"}`}
    >
      <div className="container mx-auto max-w-6xl px-4">
        {!omitIntro ? (
          <header className={`mx-auto max-w-3xl text-center ${isHomepage ? "mb-8 md:mb-10" : "mb-12 md:mb-14"}`}>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy tracking-tight">
              {isHomepage ? "Transparent pricing at a glance" : "Simple, transparent pricing"}
            </h2>
            <p className="mt-4 text-base text-foreground/75 leading-relaxed">
              {isHomepage
                ? "Most clients fit these ranges. Final pricing depends on complexity, and you always get a clear quote before work begins."
                : "We believe in clear pricing with no surprises. Final pricing depends on complexity, but here&apos;s what most clients can expect:"}
            </p>
          </header>
        ) : null}

        <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-4 ${isHomepage ? "mb-8 md:mb-10" : "mb-12"}`}>
          {corePricing.map((row) => (
            <article
              key={row.title}
              className="flex flex-col rounded-2xl border border-border bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold uppercase tracking-wide text-gold">{row.title}</h3>
              <p className="mt-3 text-lg font-bold text-navy leading-snug">{row.range}</p>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed flex-1">{row.note}</p>
            </article>
          ))}
        </div>

        <p className={`text-center text-sm font-medium text-navy ${isHomepage ? "mb-8 md:mb-10" : "mb-12 md:mb-14"}`}>
          You&apos;ll always receive a clear quote before any work begins.
        </p>

        {isHomepage ? (
          <div className="rounded-2xl border border-border bg-white p-6 md:p-8 text-center shadow-sm">
            <h3 className="font-display text-2xl font-bold text-navy">Want the full breakdown?</h3>
            <p className="mt-3 text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
              See full plan comparisons, detailed pricing notes, and the right fit for your situation.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/pricing"
                className="inline-flex h-12 min-w-[220px] items-center justify-center rounded-md bg-navy px-7 text-sm font-semibold text-white shadow-sm hover:bg-navy-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2"
              >
                View full pricing
              </Link>
              <Link
                href="/get-started"
                className="inline-flex h-12 min-w-[220px] items-center justify-center rounded-md border-2 border-gold px-7 text-sm font-semibold text-gold hover:bg-gold hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
              >
                Start your return
              </Link>
            </div>
          </div>
        ) : (
          <>
        <div className="rounded-2xl border border-navy/15 bg-navy/[0.03] p-6 md:p-10 mb-14 md:mb-16">
          <h3 className="font-display text-2xl font-bold text-navy text-center mb-2">What you&apos;re paying for</h3>
          <p className="text-center text-sm text-muted-foreground max-w-2xl mx-auto mb-8">
            When you work with us, you&apos;re not just paying for forms — you&apos;re paying for:
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto">
            {valuePoints.map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-sm text-foreground/90">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                </span>
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center text-sm font-semibold text-navy">
            No shortcuts. No missed details. No surprises.
          </p>
        </div>

        <div className="mb-14 md:mb-16">
          <h3 className="font-display text-2xl font-bold text-navy text-center mb-2">Ongoing support plans</h3>
          <p className="text-center text-sm text-muted-foreground mb-8">
            Optional packages — ask about bundling and savings with monthly plans.
          </p>
          <div className="grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <article
                key={plan.name}
                className="flex flex-col rounded-2xl border border-border bg-white p-6 shadow-sm"
              >
                <h4 className="text-lg font-bold text-navy capitalize">{plan.name}</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{plan.audience}</p>
                <ul className="mt-5 space-y-2.5 flex-1">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-foreground/90">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 pt-4 border-t border-border text-base font-bold text-navy">{plan.price}</p>
              </article>
            ))}
          </div>
        </div>

        <div
          className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-5 md:p-6 mb-14 md:mb-16"
          role="note"
        >
          <div className="flex flex-col sm:flex-row sm:items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <AlertTriangle className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h3 className="font-semibold text-navy">Important pricing notes</h3>
              <ul className="mt-3 space-y-2 text-sm text-foreground/85 list-disc pl-5">
                {pricingNotes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
              <p className="mt-4 text-sm font-medium text-navy">
                We&apos;ll always review pricing with you before starting any work.
              </p>
            </div>
          </div>
        </div>

        <PricingPositioning />

        <div className="rounded-2xl border border-border bg-white p-8 md:p-10 text-center shadow-sm">
          <h3 className="font-display text-2xl font-bold text-navy">Ready to get started?</h3>
          <p className="mt-3 text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Get a clear quote, upload your documents securely, and let us handle the rest.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/get-started"
              className="inline-flex h-12 min-w-[200px] items-center justify-center rounded-md bg-gold px-7 text-sm font-semibold text-white shadow-sm hover:bg-gold-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              Start your return
            </Link>
            <Link
              href="/contact#schedule"
              className="inline-flex h-12 min-w-[200px] items-center justify-center rounded-md border-2 border-navy px-7 text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2"
            >
              Book a consultation
            </Link>
          </div>
        </div>
          </>
        )}
      </div>
    </section>
  )
}
