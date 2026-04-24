import { PricingSection } from "@/components/home/pricing-section"
import { MarketingPageHeader } from "@/components/marketing/page-shell"

export const metadata = {
  title: "Pricing | Rick Accounting Inc.",
  description:
    "Transparent pricing ranges for individual and business tax, bookkeeping, and payroll. Clear quotes before work begins.",
}

export default function PricingPage() {
  return (
    <div className="bg-background">
      <div className="py-12 md:py-16">
        <div className="container mx-auto max-w-6xl px-4">
          <MarketingPageHeader
            title="Pricing"
            description="Clear ranges and optional ongoing plans. Final fees depend on complexity — you'll always get a written quote before we start."
            badge="No surprises"
          />
          <p className="mx-auto mt-6 max-w-2xl text-center text-base text-foreground/75 leading-relaxed">
            Here&apos;s what most clients can expect before we tailor a quote to your situation.
          </p>
        </div>
      </div>
      <PricingSection omitIntro />
    </div>
  )
}
