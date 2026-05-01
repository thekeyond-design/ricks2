import Link from "next/link"
import { MarketingPageHeader } from "@/components/marketing/page-shell"
import { Shield } from "lucide-react"

export const metadata = { title: "Staff access | Rick Accounting" }

export default function StaffAccessPage() {
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-xl space-y-8 px-4">
        <MarketingPageHeader
          title="Staff & internal access"
          description="This page is for Rick Accounting team members. Client sign-in stays on the main login page."
          badge="Internal"
        />

        <section className="rounded-2xl border bg-white p-6 shadow-sm space-y-4">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
            <Shield className="h-4 w-4 text-gold" />
            Sign in at your private console URL
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The staff dashboard is not at <span className="font-mono text-xs">/admin</span>. Each environment uses a
            long random path segment (set in hosting as{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">STAFF_CONSOLE_SEGMENT</code>) so the console URL is
            not guessable.{" "}
            <strong className="text-foreground">Ask your administrator for the full bookmark</strong> — it is not
            published on this marketing site.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>After you open that URL, you will be prompted to sign in with your staff credentials.</li>
            <li>Public sign-up always creates <strong className="text-foreground">client</strong> accounts only.</li>
            <li>Promoting someone to staff or admin is done in Supabase (or your internal tools), not from the website.</li>
          </ul>
        </section>

        <p className="text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-semibold text-navy hover:text-gold">
            ← Client portal login
          </Link>
        </p>
      </div>
    </div>
  )
}
