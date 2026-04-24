import { Building2, ShieldCheck } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"

export const metadata = { title: "About | Rick Accounting" }

export default function AboutPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-5">
        <MarketingPageHeader
          title="About Rick Accounting Inc."
          description="Serving clients since 1994, Rick Accounting combines local trust with modern secure workflows for tax, bookkeeping, payroll, and advisory support."
          badge="Local Legacy, Modern Workflow"
        />
        <section className="grid gap-4 md:grid-cols-2">
          <MarketingInfoCard icon={Building2} title="Established Presence" description="Thomasville roots with long-term client relationships and continuity." />
          <MarketingInfoCard icon={ShieldCheck} title="Secure Service Model" description="We prioritize secure upload, controlled access, and clear communication." />
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Our approach</h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            We focus on clear communication, secure document handling, and practical planning that helps clients make confident financial decisions throughout the year.
          </p>
        </section>
      </div>
    </div>
  )
}

