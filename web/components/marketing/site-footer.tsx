import Link from "next/link"
import { LeadMagnetCapture } from "@/components/home/lead-magnet-capture"

export function SiteFooter() {
  return (
    <footer className="border-t bg-primary text-primary-foreground">
      <div className="container mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-semibold text-lg mb-2">Rick Accounting Inc.</p>
            <p className="text-primary-foreground/70 text-sm leading-relaxed">
              Trusted tax preparation, bookkeeping, payroll, and advisory services
              in Thomasville, NC since 1994.
            </p>
            <div className="mt-4 text-sm text-primary-foreground/70 space-y-1">
              <p>114 National Highway</p>
              <p>Thomasville, NC 27360</p>
            </div>
          </div>

          <div>
            <p className="font-semibold mb-3 text-sm uppercase tracking-wide text-primary-foreground/60">Services</p>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li><Link href="/individual-tax" className="hover:text-primary-foreground transition-colors">Individual Tax</Link></li>
              <li><Link href="/business-services" className="hover:text-primary-foreground transition-colors">Business Services</Link></li>
              <li><Link href="/bookkeeping-payroll" className="hover:text-primary-foreground transition-colors">Bookkeeping & Payroll</Link></li>
              <li><Link href="/audit-advisory" className="hover:text-primary-foreground transition-colors">Audit & Advisory</Link></li>
              <li><Link href="/advanced-planning" className="hover:text-primary-foreground transition-colors">Advanced Planning</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-semibold mb-3 text-sm uppercase tracking-wide text-primary-foreground/60">Quick Links</p>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              <li><Link href="/get-started" className="hover:text-primary-foreground transition-colors">Get Started</Link></li>
              <li><Link href="/pricing" className="hover:text-primary-foreground transition-colors">Pricing</Link></li>
              <li><Link href="/portal/dashboard" className="hover:text-primary-foreground transition-colors">Client Portal</Link></li>
              <li><Link href="/contact" className="hover:text-primary-foreground transition-colors">Contact</Link></li>
              <li><Link href="/resources" className="hover:text-primary-foreground transition-colors">Resources</Link></li>
              <li><Link href="/about" className="hover:text-primary-foreground transition-colors">About Us</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-primary-foreground/20 pt-8">
          <LeadMagnetCapture variant="footer" source="homepage_footer" />
        </div>

        <div className="mt-10 border-t border-primary-foreground/20 pt-6 flex flex-col sm:flex-row justify-between gap-4 text-xs text-primary-foreground/50">
          <p>© {new Date().getFullYear()} Rick Accounting Inc. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-primary-foreground/80 transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-primary-foreground/80 transition-colors">Terms of Use</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
