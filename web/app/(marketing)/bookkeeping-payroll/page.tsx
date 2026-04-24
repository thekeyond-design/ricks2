import Link from "next/link"
import { BookOpenCheck, ReceiptText } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"

export const metadata = { title: "Bookkeeping & Payroll | Rick Accounting" }

export default function BookkeepingPayrollPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-6">
        <MarketingPageHeader
          title="Bookkeeping & Payroll"
          description="Clean books and reliable payroll are the backbone of business confidence. We help you stay organized and filing-ready year-round."
          badge="Recurring Revenue Operations"
        />
        <section className="grid gap-4 md:grid-cols-2">
          <MarketingInfoCard icon={BookOpenCheck} title="Monthly Bookkeeping" description="Consistent reconciliation and close cadence you can trust." />
          <MarketingInfoCard icon={ReceiptText} title="Payroll Reliability" description="Accurate runs and filing support with fewer last-minute surprises." />
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Included capabilities</h2>
          <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
            <li>Monthly reconciliation and reporting</li>
            <li>Payroll processing and filing support</li>
            <li>QuickBooks setup, cleanup, and best practices</li>
            <li>Catch-up bookkeeping and process improvement</li>
          </ul>
        </section>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/get-started" className="inline-flex h-11 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90">
            Request Setup
          </Link>
          <Link href="/contact#schedule" className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold">
            Discuss Workflow
          </Link>
        </div>
      </div>
    </div>
  )
}

