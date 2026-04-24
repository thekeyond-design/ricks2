import { Hero } from "@/components/home/hero"
import { TrustStrip } from "@/components/home/trust-strip"
import { PricingSection } from "@/components/home/pricing-section"
import { ServicesGrid } from "@/components/home/services-grid"
import { HowItWorks } from "@/components/home/how-it-works"
import { DiscoverySection } from "@/components/home/discovery-section"
import { FaqSection } from "@/components/home/faq-section"
import { HomeFinalCta } from "@/components/home/home-final-cta"
import { MobileStickyCta } from "@/components/home/mobile-sticky-cta"
import { getTaxSeasonPublicContext } from "@/lib/tax-season"

export default function HomePage() {
  const season = getTaxSeasonPublicContext()
  return (
    <>
      <Hero season={season} />
      <TrustStrip filingLine={season.filingContextLine} />
      <ServicesGrid />
      <PricingSection />
      <HowItWorks />
      <DiscoverySection />
      <FaqSection />
      <HomeFinalCta />
      {/* Mobile-only persistent CTA — keeps primary actions thumb-reachable */}
      <MobileStickyCta />
      {/* Spacer so mobile sticky bar doesn't overlap last section */}
      <div className="h-16 sm:hidden" aria-hidden="true" />
    </>
  )
}
