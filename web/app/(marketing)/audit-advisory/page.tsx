import Link from "next/link"
import { SearchCheck, ShieldAlert } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"

export const metadata = { title: "Audit & Advisory | Rick Accounting" }

export default function AuditAdvisoryPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-4xl px-4 space-y-6">
        <MarketingPageHeader
          title="Audit & Advisory Support"
          description="We help clients navigate high-trust financial review situations with clear documentation and practical guidance."
          badge="High-Trust Engagements"
        />
        <p className="text-sm text-muted-foreground rounded-lg border border-border bg-white px-4 py-3">
          Looking for coordinated tax, protection, and legacy planning? See{" "}
          <Link href="/advanced-planning" className="font-semibold text-navy underline-offset-2 hover:underline">
            Advanced planning & financial protection
          </Link>
          .
        </p>
        <section className="grid gap-4 md:grid-cols-2">
          <MarketingInfoCard icon={SearchCheck} title="Review Readiness" description="Organize records and workflows before issues escalate." />
          <MarketingInfoCard icon={ShieldAlert} title="Notice Response" description="Structured support for IRS correspondence and related follow-up." />
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Typical engagements</h2>
          <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
            <li>IRS notice and correspondence support</li>
            <li>Internal process and record review</li>
            <li>Financial cleanup and readiness planning</li>
            <li>Tax strategy and advisory discussions</li>
          </ul>
        </section>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/contact#schedule" className="inline-flex h-11 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90">
            Discuss Needs
          </Link>
          <Link href="/portal/messages" className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold">
            Message Securely
          </Link>
        </div>
      </div>
    </div>
  )
}

