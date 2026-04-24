import Link from "next/link"
import { Building2, BriefcaseBusiness } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"

export const metadata = { title: "Business Services | Rick Accounting" }

export default function BusinessServicesPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-6">
        <MarketingPageHeader
          title="Business Services"
          description="From entity-level tax prep to advisory support, we help small businesses keep compliance strong and planning proactive."
          badge="Owner & Operator Focused"
        />
        <section className="grid gap-4 md:grid-cols-2">
          <MarketingInfoCard icon={Building2} title="Entity Support" description="LLC, S-corp, and partnership workflows with practical filing support." />
          <MarketingInfoCard icon={BriefcaseBusiness} title="Year-Round Advisory" description="Not just year-end filing — ongoing planning for better decisions." />
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">What we cover</h2>
          <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
            <li>Business tax preparation and filing</li>
            <li>Entity setup and tax strategy guidance</li>
            <li>Bookkeeping and payroll coordination</li>
            <li>Quarterly planning and estimated tax workflows</li>
          </ul>
        </section>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/get-started" className="inline-flex h-11 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90">
            Start Securely
          </Link>
          <Link href="/contact#schedule" className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold">
            Book Consultation
          </Link>
        </div>
      </div>
    </div>
  )
}

