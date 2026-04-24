import Link from "next/link"
import { ArrowRight, User, Building2, BookOpen, Banknote, Search, RefreshCw } from "lucide-react"
import type { LucideIcon } from "lucide-react"

const services: {
  icon: LucideIcon
  title: string
  description: string
  href: string
  featured: boolean
  detail: string
}[] = [
  {
    icon: User,
    title: "Individual Tax",
    description:
      "W-2 filers, 1099 workers, self-employed, investors, and everyone in between. We handle the complexity so you don't have to.",
    href: "/individual-tax",
    featured: true,
    detail: "1040 · Schedules C/D/E · Prior-year returns · IRS letters",
  },
  {
    icon: Building2,
    title: "Business Tax",
    description:
      "LLCs, S-corps, partnerships, and sole proprietors. Year-round advisory — not just a once-a-year file.",
    href: "/business-services",
    featured: false,
    detail: "1120S · 1065 · Entity selection · Tax strategy",
  },
  {
    icon: BookOpen,
    title: "Bookkeeping",
    description:
      "Monthly reconciliation, financial reports, and clean books you can actually read. QuickBooks setup and cleanup too.",
    href: "/bookkeeping-payroll",
    featured: false,
    detail: "Monthly close · QuickBooks · Catch-up · Reporting",
  },
  {
    icon: Banknote,
    title: "Payroll",
    description:
      "On-time payroll runs, quarterly filings, and W-2 issuance. Set up once, handled every cycle.",
    href: "/bookkeeping-payroll#payroll",
    featured: false,
    detail: "Direct deposit · 941/940 filings · W-2s",
  },
  {
    icon: Search,
    title: "Audit & Advisory",
    description:
      "IRS correspondence, internal reviews, financial process analysis, and proactive tax planning before problems start.",
    href: "/audit-advisory",
    featured: false,
    detail: "IRS response · Tax planning · Process review",
  },
  {
    icon: RefreshCw,
    title: "Existing Clients",
    description:
      "Already a client? Log in to upload documents, check your return status, send a message, or schedule your annual review.",
    href: "/portal/dashboard",
    featured: false,
    detail: "Upload · Status · Messages · Schedule",
  },
]

export function ServicesGrid() {
  const primaryServices = services.slice(0, 3)
  const additionalServices = services.slice(3)

  return (
    <section className="bg-background py-14 md:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mb-8 max-w-2xl md:mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold mb-3">
            What We Handle
          </p>
          <h2 className="font-display text-4xl sm:text-5xl text-navy leading-tight mb-4">
            Core services<br />
            <em>most clients need.</em>
          </h2>
          <p className="text-base text-foreground/65 leading-relaxed">
            Individual tax, business tax, and monthly bookkeeping handled by one team that knows your file.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {primaryServices.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className={`group relative flex min-h-[260px] flex-col rounded-2xl border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2
                ${s.featured
                  ? "border-gold/40 bg-navy text-white"
                  : "border-border bg-white hover:border-gold/30"
                }`}
            >
              {!s.featured && (
                <div aria-hidden className="absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r from-gold/0 via-gold/80 to-gold/0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
              )}
              {s.featured && (
                <span className="absolute top-5 right-5 rounded-full bg-gold/20 px-2.5 py-0.5 text-[11px] font-semibold text-gold uppercase tracking-wide">
                  Most Popular
                </span>
              )}

              <div className={`flex h-10 w-10 items-center justify-center rounded-lg mb-4
                ${s.featured ? "bg-white/10" : "bg-secondary"}`}
              >
                <s.icon className={`w-5 h-5 ${s.featured ? "text-gold" : "text-navy"}`} />
              </div>

              <h3 className={`font-semibold text-lg mb-2 ${s.featured ? "text-white" : "text-navy"}`}>
                {s.title}
              </h3>

              <p className={`text-sm leading-relaxed flex-1 mb-4 ${s.featured ? "text-white/75" : "text-foreground/65"}`}>
                {s.description}
              </p>

              <p className={`mb-4 text-xs font-medium tracking-wide ${s.featured ? "text-gold" : "text-muted-foreground"}`}>
                {s.detail}
              </p>

              <div className={`flex items-center gap-1.5 text-sm font-semibold
                ${s.featured ? "text-gold" : "text-navy"}`}
              >
                Learn more
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-white p-4 md:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Also available</p>
          <div className="mt-3 flex flex-wrap gap-2.5 text-sm">
            {additionalServices.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-foreground/80 hover:border-gold hover:text-gold transition-colors"
              >
                {s.title}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
