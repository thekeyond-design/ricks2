import Link from "next/link"
import { ArrowRight, ClipboardList } from "lucide-react"
import { MarketingPageHeader } from "@/components/marketing/page-shell"

type Reason = "missing" | "invalid"

export function PlanDiscoveryGate({ reason }: { reason: Reason }) {
  const title = reason === "invalid" ? "That checklist link is not valid" : "Choose your situations first"
  const description =
    reason === "invalid"
      ? "The payment step only works after you pick what applies on the Sound Familiar checklist. Start fresh below — your selections build the secure checkout page."
      : "Payment runs from your personalized checklist page. Check what applied to your last tax year, then you will see deposit and consultation options."

  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-3xl space-y-8 px-4">
        <Link
          href="/get-started#discovery"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowRight className="h-4 w-4 rotate-180" /> Back to Sound familiar
        </Link>

        <MarketingPageHeader title={title} description={description} badge="Get started" />

        <section className="rounded-2xl border bg-white p-6 shadow-sm space-y-4">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
            <ClipboardList className="h-4 w-4 text-gold" />
            What to do next
          </p>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-foreground/80">
            <li>Open the checklist and select at least one situation.</li>
            <li>Use <strong className="text-foreground">View my checklist</strong> — that opens this page with checkout.</li>
            <li>After you pay, continue to signup from the confirmation screen.</li>
          </ol>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Link
              href="/get-started#discovery"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
            >
              Open the checklist
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              Already a client? Sign in
            </Link>
            <Link
              href="/contact#schedule"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              Talk to the office
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
