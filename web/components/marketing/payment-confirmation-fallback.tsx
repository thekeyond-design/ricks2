import Link from "next/link"
import { MarketingPageHeader } from "@/components/marketing/page-shell"

type Variant = "missing_params" | "record_not_found" | "stripe_unavailable"

const copy: Record<Variant, { title: string; description: string; badge: string }> = {
  missing_params: {
    badge: "Link issue",
    title: "This confirmation link is incomplete",
    description:
      "Payment success pages need the full link from Stripe (including session details). If you paid, check your email for a receipt or return from the same browser tab after checkout.",
  },
  record_not_found: {
    badge: "Lookup",
    title: "We could not match that payment yet",
    description:
      "The link may be expired, mistyped, or the payment is still processing. Save your Stripe receipt email and contact the office — we can connect it manually.",
  },
  stripe_unavailable: {
    badge: "Verification",
    title: "We could not verify payment with Stripe",
    description:
      "The site may be missing payment configuration, or Stripe was temporarily unavailable. If you were charged, contact the office with your receipt.",
  },
}

export function PaymentConfirmationFallback({ variant }: { variant: Variant }) {
  const c = copy[variant]
  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-3xl space-y-6 px-4">
        <MarketingPageHeader title={c.title} description={c.description} badge={c.badge} />
        <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-foreground">Where to go next</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/get-started#discovery" className="font-medium text-gold hover:underline">
                Start or resume onboarding
              </Link>{" "}
              — checklist and payment
            </li>
            <li>
              <Link href="/login" className="font-medium text-navy hover:underline">
                Sign in to the client portal
              </Link>{" "}
              — if you already created an account
            </li>
            <li>
              <Link href="/contact#schedule" className="font-medium text-navy hover:underline">
                Schedule or message the office
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
