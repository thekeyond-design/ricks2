import { SiteHeader } from "@/components/marketing/site-header"
import { SiteFooter } from "@/components/marketing/site-footer"
import { MarketingConsentGate } from "@/components/marketing/marketing-consent-gate"

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(27,61,114,0.08),transparent)]" aria-hidden />
      <div className="relative flex min-h-screen flex-col">
        <div className="h-1 w-full shrink-0 bg-gradient-to-r from-navy via-gold to-navy" aria-hidden />
        <SiteHeader />
        <main className="relative flex-1">{children}</main>
        <SiteFooter />
        <MarketingConsentGate />
      </div>
    </div>
  )
}
