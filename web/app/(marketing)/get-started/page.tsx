import Link from "next/link"
import { ShieldCheck, Upload, UserPlus, CalendarCheck2, ArrowRight, AlertCircle } from "lucide-react"
import { MarketingPageHeader, MarketingInfoCard } from "@/components/marketing/page-shell"
import { DiscoverySection } from "@/components/home/discovery-section"

export const metadata = { title: "Get Started | Rick Accounting" }

const steps = [
  { icon: Upload, title: "Select what applies", desc: "Use the Sound Familiar checklist to build your tailored intake list." },
  { icon: CalendarCheck2, title: "Choose paid start path", desc: "Pick either onboarding deposit or lower-cost consultation." },
  { icon: UserPlus, title: "Then create your account", desc: "After payment, continue to secure signup and portal onboarding." },
]

export default async function GetStartedPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>
}) {
  const { notice } = await searchParams
  const showInvalidCheckout = notice === "invalid_checkout"

  return (
    <div className="bg-background">
      <div className="container mx-auto max-w-5xl space-y-8 px-4 py-16">
        <MarketingPageHeader
          title="Start Securely"
          description="Use this guided path to generate your quote, complete payment, then continue to signup and secure onboarding."
          badge="New Client Onboarding"
        />

        {showInvalidCheckout ? (
          <div
            role="status"
            className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-700" aria-hidden />
            <p>
              Checkout did not start — go back through the checklist, accept the terms, and try again.{" "}
              <Link href="/login" className="font-semibold text-amber-950 underline underline-offset-2 hover:text-navy">
                Existing client? Sign in here.
              </Link>
            </p>
          </div>
        ) : null}

        <p className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium text-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-gold" /> No tax documents through regular email
        </p>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/get-started#discovery"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gold px-5 text-sm font-semibold text-white shadow-sm hover:bg-gold/90"
          >
            Sound Familiar checklist <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-5 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
          >
            I already have an account
          </Link>
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          {steps.map((step, idx) => (
            <div key={step.title} className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Step {idx + 1}</p>
              <MarketingInfoCard icon={step.icon} title={step.title} description={step.desc} />
            </div>
          ))}
        </section>
      </div>

      <DiscoverySection ctaHref="/contact#schedule" ctaLabel="Need help? Schedule consultation" />

      <div className="container mx-auto max-w-5xl px-4 pb-16">
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">How this works now</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Start with the checklist above, then use <strong className="text-foreground">View my checklist</strong> to
            open payment (deposit or consultation). After Stripe confirms, continue to signup from that page.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/get-started#discovery"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark"
            >
              Go to checklist &amp; payment
            </Link>
            <Link href="/contact#schedule" className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold">
              Need help first? Schedule a call
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}

