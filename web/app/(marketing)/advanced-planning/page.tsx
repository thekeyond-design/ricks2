import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileText,
  Landmark,
  Shield,
  Sparkles,
  Target,
  Users,
} from "lucide-react"
import { MarketingPageHeader } from "@/components/marketing/page-shell"

export const metadata = {
  title: "Advanced Planning & Financial Protection | Rick Accounting Inc.",
  description:
    "Tax strategy, coordinated risk protection, and estate planning alignment — one team helping you protect income, reduce tax legally, and plan ahead.",
}

const helpYouDo = [
  "Minimize taxes legally and strategically",
  "Protect income, assets, and business operations",
  "Ensure your family and legacy are structured correctly with the right professionals",
  "Avoid costly mistakes before they happen",
] as const

const pillarTax = [
  "Individual and business tax preparation",
  "Year-round tax planning",
  "IRS correspondence and audit support",
] as const

const pillarInsurance = [
  "Life insurance strategy (income protection, wealth transfer)",
  "Business protection (key person, buy-sell funding)",
  "Disability and income protection",
  "Policy reviews to reduce gaps or unnecessary cost",
] as const

const pillarEstate = [
  "Wills and trusts coordination with your attorney",
  "Beneficiary and asset structuring",
  "Business succession planning guidance",
  "Tax-efficient wealth transfer strategies",
] as const

const packages = [
  {
    name: "Protection & planning review",
    tag: "Entry point",
    items: ["Tax return review", "Insurance gap analysis (coordination)", "Estate structure check (non-legal)"],
    price: "$500 – $1,500",
    note: "Scoped to your situation after a short discovery call.",
  },
  {
    name: "Business owner strategy plan",
    tag: "High-touch",
    items: [
      "Tax minimization strategies",
      "Entity structure review",
      "Insurance and risk alignment (with licensed partners)",
      "Succession planning guidance",
    ],
    price: "$2,000 – $5,000+",
    note: "Complexity and entity count affect the final quote.",
  },
  {
    name: "Ongoing advisory",
    tag: "Best fit for continuity",
    items: ["Everything in the reviews and strategy plan, as applicable", "Year-round strategy", "Quarterly reviews"],
    price: "$500 – $2,000/month",
    note: "Custom retainers based on scope and meeting cadence.",
  },
] as const

const claritySteps = [
  { step: 1, title: "Tax review", desc: "Compliance, filings, and opportunities on the table." },
  { step: 2, title: "Risk protection review", desc: "Coverage and gaps reviewed with licensed professionals as needed." },
  { step: 3, title: "Estate alignment", desc: "Beneficiaries, titling, and succession aligned with your attorney." },
  { step: 4, title: "Ongoing optimization", desc: "Quarterly rhythm so tax, risk, and legacy stay in sync." },
] as const

const whoAttracts = [
  "Business owners (roughly $500K–$5M revenue)",
  "Real estate investors",
  "High-income W-2 earners",
  "Families building multi-year wealth",
] as const

export default function AdvancedPlanningPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-10">
        <MarketingPageHeader
          title="Complete financial protection — not just tax filing"
          description="Most firms stop at filing your taxes. We go further — helping you protect what you earn, reduce what you owe legally, and plan for what comes next."
          badge="Advanced planning"
        />

        <section className="rounded-2xl border bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-navy">What we help you do</h2>
          <ul className="space-y-2">
            {helpYouDo.map((line) => (
              <li key={line} className="flex gap-2 text-sm text-foreground/90">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                {line}
              </li>
            ))}
          </ul>
          <p className="text-sm font-semibold text-navy pt-2 border-t border-border">One team. One strategy. No gaps.</p>
        </section>

        <section
          className="rounded-2xl border border-amber-200/90 bg-amber-50/90 p-5 md:p-6"
          aria-labelledby="compliance-heading"
        >
          <div className="flex gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-800 mt-0.5" aria-hidden />
            <div>
              <h2 id="compliance-heading" className="text-base font-bold text-navy">
                How we work (licensing and roles)
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-foreground/85 list-disc pl-4">
                <li>
                  <strong>Insurance:</strong> We do not sell insurance products. We coordinate strategy and analysis
                  alongside <strong>licensed agents and brokers</strong> who place coverage when you choose to move
                  forward.
                </li>
                <li>
                  <strong>Estate planning:</strong> We are <strong>not a law firm</strong>. We provide estate planning{" "}
                  <strong>coordination</strong>, tax-aware structuring ideas, and document handoffs — working with{" "}
                  <strong>estate attorneys</strong> you engage for wills, trusts, and legal instruments.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-navy text-center">Three core pillars</h2>
          <div className="grid gap-5 md:grid-cols-3">
            <article className="rounded-2xl border border-border bg-white p-5 shadow-sm flex flex-col">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-pale text-navy">
                <Landmark className="h-5 w-5" aria-hidden />
              </div>
              <h3 className="mt-3 text-base font-bold text-navy">Tax strategy & compliance</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground flex-1">
                {pillarTax.map((x) => (
                  <li key={x} className="flex gap-2">
                    <span className="text-gold font-bold">·</span>
                    {x}
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-2xl border border-border bg-white p-5 shadow-sm flex flex-col">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-pale text-navy">
                <Shield className="h-5 w-5" aria-hidden />
              </div>
              <h3 className="mt-3 text-base font-bold text-navy">Insurance & risk protection</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground flex-1">
                {pillarInsurance.map((x) => (
                  <li key={x} className="flex gap-2">
                    <span className="text-gold font-bold">·</span>
                    {x}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs font-medium text-navy border-t border-border pt-3 leading-relaxed">
                We don&apos;t sell policies — we help you design protection strategies with licensed partners who do.
              </p>
            </article>

            <article className="rounded-2xl border border-border bg-white p-5 shadow-sm flex flex-col">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-pale text-navy">
                <FileText className="h-5 w-5" aria-hidden />
              </div>
              <h3 className="mt-3 text-base font-bold text-navy">Estate & legacy planning</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground flex-1">
                {pillarEstate.map((x) => (
                  <li key={x} className="flex gap-2">
                    <span className="text-gold font-bold">·</span>
                    {x}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs font-medium text-navy border-t border-border pt-3 leading-relaxed">
                Make sure what you built actually goes where you want — with your attorney driving legal documents.
              </p>
            </article>
          </div>
        </section>

        <section className="space-y-4">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-2xl font-bold text-navy">Advanced planning services</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              For clients who want more than tax filing alone. Fees are examples — you receive a written scope and quote
              before work begins.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {packages.map((pkg) => (
              <article key={pkg.name} className="flex flex-col rounded-2xl border border-border bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-gold">{pkg.tag}</p>
                <h3 className="mt-1 text-base font-bold text-navy">{pkg.name}</h3>
                <ul className="mt-3 space-y-2 text-sm text-foreground/85 flex-1">
                  {pkg.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-lg font-bold text-navy">{pkg.price}</p>
                <p className="mt-1 text-xs text-muted-foreground">{pkg.note}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-navy/15 bg-navy/[0.04] p-6 md:p-8">
          <h2 className="font-display text-xl font-bold text-navy flex items-center gap-2">
            <Target className="h-5 w-5 text-gold shrink-0" aria-hidden />
            Why this matters
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-foreground/85">
            <li>Many people have insurance but don&apos;t know what it actually covers.</li>
            <li>Many have a will or trust that is outdated or incomplete.</li>
            <li>Many file taxes on time but miss long-term strategy across accounts, entities, and beneficiaries.</li>
          </ul>
          <p className="mt-4 text-sm font-semibold text-navy">
            That&apos;s where costly mistakes happen. We help make sure tax, protection, and legacy direction work
            together — not in separate silos.
          </p>
        </section>

        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="font-display text-xl font-bold text-navy flex items-center gap-2">
            <Users className="h-5 w-5 text-gold shrink-0" aria-hidden />
            Who this work attracts
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            {whoAttracts.map((line) => (
              <li key={line} className="flex gap-2">
                <ArrowRight className="h-4 w-4 shrink-0 text-gold mt-0.5" aria-hidden />
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-foreground/80">
            If that sounds like you, a strategy session is the fastest way to see whether we&apos;re the right
            quarterback for your next chapter.
          </p>
        </section>

        <section className="rounded-2xl border border-gold/30 bg-gradient-to-b from-gold-pale/50 to-white p-6 md:p-8 shadow-sm">
          <div className="flex items-start gap-2">
            <Sparkles className="h-5 w-5 text-gold shrink-0 mt-0.5" aria-hidden />
            <div>
              <h2 className="font-display text-xl font-bold text-navy">The Financial Clarity System™</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                A simple framework we use to keep everything aligned — not a product name for sale of insurance or legal
                services.
              </p>
            </div>
          </div>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {claritySteps.map((s) => (
              <li
                key={s.step}
                className="rounded-xl border border-border bg-white/90 p-4 text-sm shadow-sm"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                  {s.step}
                </span>
                <p className="mt-2 font-semibold text-navy">{s.title}</p>
                <p className="mt-1 text-muted-foreground leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-semibold text-navy">Bottom line</p>
          <p className="mt-3 text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            The goal is to be the <strong className="text-foreground">central advisor</strong> coordinating tax,
            protection, and legacy direction — not a one-off preparer, not a policy salesperson, and not a substitute for
            your attorney. When those roles stay clear, you get better decisions and fewer gaps.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/contact#schedule"
              className="inline-flex h-12 min-w-[220px] items-center justify-center rounded-lg bg-navy px-6 text-sm font-semibold text-white hover:bg-navy/90"
            >
              Book a strategy session
            </Link>
            <Link
              href="/get-started"
              className="inline-flex h-12 min-w-[220px] items-center justify-center rounded-lg border-2 border-navy px-6 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
            >
              Start your return
            </Link>
          </div>
        </section>

        <p className="text-center text-xs text-muted-foreground">
          Services described here may involve third-party professionals you select. Nothing on this page is tax, legal,
          or insurance advice until you engage us under a written agreement.
        </p>
      </div>
    </div>
  )
}
