import Link from "next/link"
import { ShieldCheck, Landmark, FileBadge2, ArrowRight } from "lucide-react"

const pillars = [
  {
    icon: Landmark,
    title: "Tax Strategy & Compliance",
    points: [
      "Individual and business tax preparation",
      "Year-round tax planning",
      "IRS correspondence and audit support",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Insurance & Risk Protection",
    points: [
      "Life, business, and income protection strategy",
      "Policy review to spot gaps or overpaying",
      "Coordinated planning with licensed professionals",
    ],
  },
  {
    icon: FileBadge2,
    title: "Estate & Legacy Coordination",
    points: [
      "Wills and trusts planning coordination",
      "Beneficiary and asset structure review",
      "Business succession planning guidance",
    ],
  },
]

export function FinancialProtectionPillars() {
  return (
    <section className="bg-muted/20 py-14 md:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold">Complete Financial Protection</p>
          <h2 className="mt-2 font-display text-4xl leading-tight text-navy sm:text-5xl">
            Not just filing.<br />
            <em>Everything aligned.</em>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-foreground/70 sm:text-base">
            We connect tax strategy, risk protection, and legacy planning so your decisions work together instead of in
            separate silos.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="rounded-2xl border bg-white p-5 shadow-sm">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-pale text-navy">
                <pillar.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-base font-semibold text-navy">{pillar.title}</h3>
              <ul className="mt-3 space-y-1.5 text-sm text-foreground/75">
                {pillar.points.map((point) => (
                  <li key={point}>- {point}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-gold/30 bg-white p-5 shadow-sm">
          <p className="text-sm text-foreground/80">
            Ready to align your tax plan, protection strategy, and long-term goals with one team?
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              href="/contact?focus=schedule"
              className="inline-flex h-11 items-center justify-center gap-1 rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
            >
              Book a strategy session <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/get-started"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              Start your return
            </Link>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Insurance services are coordinated with licensed professionals. Estate planning support is strategic
            coordination and does not replace legal advice.
          </p>
        </div>
      </div>
    </section>
  )
}
