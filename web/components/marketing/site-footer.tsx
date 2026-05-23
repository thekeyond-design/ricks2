import Link from "next/link"
import { LeadMagnetCapture } from "@/components/home/lead-magnet-capture"

export function SiteFooter() {
  return (
    <footer className="border-t bg-[#15171d] text-white">
      <div className="container mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="text-sm font-semibold">Browse Our Website</p>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/individual-tax" className="hover:text-white transition-colors">Tax Preparation</Link></li>
              <li><Link href="/get-started" className="hover:text-white transition-colors">Tax Filing</Link></li>
              <li><Link href="/bookkeeping-payroll" className="hover:text-white transition-colors">Payroll Services</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Contact Information</p>
            <div className="mt-3 space-y-2 text-sm text-white/80">
              <p>Phone: <span className="font-semibold text-white">Soon</span></p>
              <p>Email: <a href="mailto:info@ricksaccounting.com" className="font-semibold text-white hover:underline">info@ricksaccounting.com</a></p>
              <p>Address: 114 National Highway<br />Thomasville, NC 27360</p>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold">Office Hours</p>
            <div className="mt-3 space-y-3 text-sm text-white/80">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Non-tax season</p>
                <p className="mt-1">Mon - Thu: 9:00 am - 4:00 pm</p>
                <p>Friday: 9:00 am - 1:00 pm</p>
                <p>Sat - Sun: Closed</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Tax season (Feb 1 - Apr 15)</p>
                <p className="mt-1">Mon - Thu: 9:00 am - 7:00 pm</p>
                <p>Friday: 9:00 am - 5:00 pm</p>
                <p>Saturday: 9:00 am - 2:00 pm</p>
                <p>Sunday: Closed</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/20 pt-8">
          <LeadMagnetCapture variant="footer" source="homepage_footer" />
        </div>

        <div className="mt-10 border-t border-white/20 pt-6 flex flex-col sm:flex-row justify-between gap-4 text-xs text-white/50">
          <p>© {new Date().getFullYear()} Rick Accounting Inc. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-white/80 transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white/80 transition-colors">Terms of Use</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
