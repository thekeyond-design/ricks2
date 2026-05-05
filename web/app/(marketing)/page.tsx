import { Hero } from "@/components/home/hero"
import { HomeJourneyStrip } from "@/components/home/home-journey-strip"
import { TrustStrip } from "@/components/home/trust-strip"
import { PricingSection } from "@/components/home/pricing-section"
import { ServicesGrid } from "@/components/home/services-grid"
import { HowItWorks } from "@/components/home/how-it-works"
import { FinancialProtectionPillars } from "@/components/home/financial-protection-pillars"
import { HomeFinalCta } from "@/components/home/home-final-cta"
import { HomeChatWidget } from "@/components/home/home-chat-widget"
import { MobileStickyCta } from "@/components/home/mobile-sticky-cta"
import { getTaxSeasonPublicContext } from "@/lib/tax-season"

export default function HomePage() {
  const season = getTaxSeasonPublicContext()
  return (
    <>
      <Hero season={season} />
      <HomeJourneyStrip />
      <TrustStrip filingLine={season.filingContextLine} />
      <ServicesGrid />
      <PricingSection variant="homepage" />
      <HowItWorks />
      <FinancialProtectionPillars />
      <HomeFinalCta />
      <HomeChatWidget />
      {/* Mobile-only persistent CTA — keeps primary actions thumb-reachable */}
      <MobileStickyCta />
      {/* Spacer so mobile sticky bar doesn't overlap last section */}
      <div className="h-16 sm:hidden" aria-hidden="true" />
    </>
  )
}
