import Link from "next/link"
import { FileCheck, BadgeDollarSign } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"

export const metadata = { title: "Individual Tax Services | Rick Accounting" }

export default function IndividualTaxPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-6">
        <MarketingPageHeader
          title="Individual Tax Services"
          description="We prepare individual returns for W-2 employees, contractors, self-employed clients, retirees, and investors with a secure, transparent process."
          badge="Personal Tax Support"
        />
        <section className="grid gap-4 md:grid-cols-2">
          <MarketingInfoCard icon={FileCheck} title="Return Preparation" description="Clear intake and review workflows for standard and complex individual filings." />
          <MarketingInfoCard icon={BadgeDollarSign} title="Planning Mindset" description="We look for opportunities and common savings prompts before filing." />
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Common support areas</h2>
          <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
            <li>W-2 and multi-state returns</li>
            <li>1099, side-income, and self-employment reporting</li>
            <li>Prior-year and amended return support</li>
            <li>IRS letters and notice response</li>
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

