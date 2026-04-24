import Link from "next/link"
import { Calendar, Check, Download, MessageSquare } from "lucide-react"

const chooseUsPoints = [
  "We don't just file returns — we reduce risk and catch what others miss.",
  "You're not starting over every year — we know your history.",
  "Secure, paperless process — no lost documents or risky email attachments.",
  "Year-round support when life or business changes.",
  "Real people who know your file — not a seasonal pop-up desk.",
] as const

const comparisonRows: { lowCost: string; rick: string }[] = [
  { lowCost: "One-time service", rick: "Year-round relationship" },
  { lowCost: "Limited review", rick: "Thorough, experienced review" },
  { lowCost: "Little support after filing", rick: "Ongoing access and guidance" },
  { lowCost: "Higher risk of missed items", rick: "Accuracy-focused process" },
]

const serviceTiers = [
  {
    name: "Basic",
    tag: "Tax prep focus",
    desc: "Annual return preparation and filing with clear communication — ideal when your situation is straightforward.",
    highlight: false,
  },
  {
    name: "Standard",
    tag: "Tax + support",
    desc: "Return work plus structured check-ins and portal support — where most individuals and families land.",
    highlight: true,
  },
  {
    name: "Premium",
    tag: "Tax + strategy",
    desc: "Bundled bookkeeping, planning, and advisory options for owners who want fewer surprises all year.",
    highlight: false,
  },
] as const

export function PricingPositioning() {
  return (
    <div className="space-y-14 md:space-y-16 mb-14 md:mb-16">
      <div className="rounded-2xl border border-border bg-white p-6 md:p-10 shadow-sm">
        <h3 className="font-display text-2xl font-bold text-navy text-center md:text-left">
          Why clients choose us over cheaper options
        </h3>
        <p className="mt-3 text-sm text-muted-foreground text-center md:text-left max-w-3xl">
          {`Most people don't say "this costs too much" — they mean "I don't see why it's worth it."`}{" "}
          Here is what you get that volume-focused shops typically do not prioritize.
        </p>
        <ul className="mt-8 space-y-3 max-w-3xl mx-auto md:mx-0">
          {chooseUsPoints.map((line) => (
            <li key={line} className="flex gap-3 text-sm text-foreground/90">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-navy/15 bg-white p-6 md:p-8 shadow-sm overflow-hidden">
        <h3 className="font-display text-2xl font-bold text-navy text-center mb-2">Not all tax preparation is the same</h3>
        <p className="text-center text-sm text-muted-foreground mb-8 max-w-2xl mx-auto">
          Same IRS forms — very different risk, review depth, and support after the return is filed.
        </p>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[520px] text-sm text-left">
            <thead>
              <tr className="bg-muted/60 border-b border-border">
                <th scope="col" className="px-4 py-3 font-semibold text-navy w-[42%]">
                  Low-cost preparer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-gold bg-navy/5 w-[58%]">
                  Rick Accounting Inc.
                </th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row, i) => (
                <tr key={row.lowCost} className={i % 2 === 0 ? "bg-white" : "bg-muted/20"}>
                  <td className="px-4 py-3 text-muted-foreground border-r border-border/80">{row.lowCost}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{row.rick}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-center text-sm font-medium text-navy">
          Ranges and “starting at” figures keep flexibility — you always get a written quote before work begins.
        </p>
      </div>

      <div className="rounded-2xl border border-gold/25 bg-gradient-to-b from-gold-pale/40 to-white p-6 md:p-8 shadow-sm">
        <h3 className="font-display text-xl font-bold text-navy text-center">Not sure where you fit?</h3>
        <p className="mt-2 text-center text-sm text-muted-foreground max-w-lg mx-auto">
          We&apos;ll walk you through it — no pressure, no jargon wall. Pick a small step that matches where you are
          today.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch justify-center gap-3">
          <Link
            href="/contact#schedule"
            className="inline-flex h-11 flex-1 min-w-[160px] items-center justify-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90"
          >
            <Calendar className="h-4 w-4 shrink-0" aria-hidden />
            Free consultation
          </Link>
          <Link
            href="/contact#quote"
            className="inline-flex h-11 flex-1 min-w-[160px] items-center justify-center gap-2 rounded-lg border-2 border-navy px-4 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
          >
            <MessageSquare className="h-4 w-4 shrink-0" aria-hidden />
            Get a quote
          </Link>
          <Link
            href="/resources"
            className="inline-flex h-11 flex-1 min-w-[160px] items-center justify-center gap-2 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden />
            Checklist downloads
          </Link>
        </div>
      </div>

      <div>
        <h3 className="font-display text-2xl font-bold text-navy text-center mb-2">Service levels (pick your depth)</h3>
        <p className="text-center text-sm text-muted-foreground mb-8 max-w-2xl mx-auto">
          Most clients land in the middle — enough support to stay organized without paying for extras you do not need.
        </p>
        <div className="grid gap-5 md:grid-cols-3">
          {serviceTiers.map((tier) => (
            <article
              key={tier.name}
              className={`flex flex-col rounded-2xl border p-6 shadow-sm ${
                tier.highlight
                  ? "border-gold bg-white ring-2 ring-gold/25 ring-offset-2 ring-offset-muted/30"
                  : "border-border bg-white"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gold">{tier.tag}</p>
              <h4 className="mt-1 text-lg font-bold text-navy">{tier.name}</h4>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed flex-1">{tier.desc}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-navy/[0.04] px-6 py-8 md:px-10 text-center">
        <p className="text-sm font-semibold text-navy">Reality check</p>
        <p className="mt-3 text-sm text-foreground/80 max-w-2xl mx-auto leading-relaxed">
          Clear positioning can mean fewer total inquiries — and a better fit when people reach out. We would rather
          serve the right clients well than compete on discount fees that invite rework and burnout.
        </p>
        <p className="mt-6 text-base font-display font-bold text-navy">The right clients choose us.</p>
      </div>
    </div>
  )
}
