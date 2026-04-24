import Link from "next/link"
import { ShieldCheck, Upload, UserPlus, CalendarCheck2 } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"
import { DiscoverySection } from "@/components/home/discovery-section"

export const metadata = { title: "Get Started | Rick Accounting" }

const steps = [
  { icon: UserPlus, title: "Create your secure account", desc: "Set up your client portal in a few minutes." },
  { icon: Upload, title: "Upload your documents", desc: "Submit W-2s, 1099s, and supporting forms securely." },
  { icon: CalendarCheck2, title: "Book if needed", desc: "Choose phone, virtual, or in-office support." },
]

export default function GetStartedPage() {
  return (
    <div className="bg-background">
      <div className="container mx-auto max-w-5xl space-y-8 px-4 py-16">
        <MarketingPageHeader
          title="Start Securely"
          description="Use the checklist below to flag what applied to you last year, then create your account and upload documents."
          badge="New Client Onboarding"
        />
        <p className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium text-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-gold" /> No tax documents through regular email
        </p>

        <section className="grid gap-4 md:grid-cols-3">
          {steps.map((step, idx) => (
            <div key={step.title} className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Step {idx + 1}</p>
              <MarketingInfoCard icon={step.icon} title={step.title} description={step.desc} />
            </div>
          ))}
        </section>
      </div>

      <DiscoverySection ctaHref="/signup" ctaLabel="Create portal account" />

      <div className="container mx-auto max-w-5xl px-4 pb-16">
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Choose your next action</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className="inline-flex h-11 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90">
              Create Portal Account
            </Link>
            <Link href="/portal/upload" className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold">
              Upload Documents
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}

