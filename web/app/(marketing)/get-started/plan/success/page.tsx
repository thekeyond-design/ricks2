import Link from "next/link"
import type Stripe from "stripe"
import { CheckCircle2, CreditCard } from "lucide-react"
import { createAdminClient } from "@/lib/supabase/admin"
import { getStripeServerClient } from "@/lib/stripe/server"
import {
  cancelPendingAbandonQuoteForToken,
  enqueuePaidNoSignupReminders,
} from "@/lib/scheduled-email-queue"
import { MarketingPageHeader } from "@/components/marketing/page-shell"
import { PaymentConfirmationFallback } from "@/components/marketing/payment-confirmation-fallback"

export const metadata = { title: "Payment received | Rick Accounting" }

type QuoteRow = {
  id: string
  quote_token: string
  entry_path: "deposit" | "consultation"
  amount_cents: number
  status: "checkout_started" | "paid" | "cancelled"
}

export default async function PlanCheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; quote?: string }>
}) {
  const sp = await searchParams
  const sessionId = sp.session_id?.trim()
  const quoteToken = sp.quote?.trim()
  if (!sessionId || !quoteToken) {
    return <PaymentConfirmationFallback variant="missing_params" />
  }

  const admin = createAdminClient()
  const { data: quoteRaw, error: quoteError } = await admin
    .from("onboarding_quotes")
    .select("id, quote_token, entry_path, amount_cents, status")
    .eq("quote_token", quoteToken)
    .single()

  if (quoteError || !quoteRaw) {
    return <PaymentConfirmationFallback variant="record_not_found" />
  }
  const quote = quoteRaw as QuoteRow

  let session: Stripe.Checkout.Session
  try {
    const stripe = getStripeServerClient()
    session = await stripe.checkout.sessions.retrieve(sessionId)
  } catch {
    return <PaymentConfirmationFallback variant="stripe_unavailable" />
  }
  const metadataToken = session.metadata?.quote_token
  const isPaid = session.payment_status === "paid" && metadataToken === quoteToken
  const payerEmail =
    session.customer_details?.email ??
    (typeof session.customer_email === "string" ? session.customer_email : null)

  if (isPaid && quote.status !== "paid") {
    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id ?? null

    await admin
      .from("onboarding_quotes")
      .update({
        status: "paid",
        stripe_payment_intent_id: paymentIntentId,
        paid_at: new Date().toISOString(),
        recovery_email: payerEmail ? payerEmail.toLowerCase() : null,
      } as never)
      .eq("id", quote.id)
  }

  if (isPaid) {
    await cancelPendingAbandonQuoteForToken(admin, quote.quote_token)
    if (payerEmail) {
      try {
        await enqueuePaidNoSignupReminders(admin, {
          quoteToken: quote.quote_token,
          email: payerEmail,
        })
      } catch {
        /* non-blocking — cron may still pick up manual follow-up */
      }
    }
  }

  if (!isPaid) {
    return (
      <div className="bg-background py-16">
        <div className="container mx-auto max-w-3xl space-y-6 px-4">
          <MarketingPageHeader
            title="We couldn't confirm payment yet"
            description="If your card was charged, send us the receipt screenshot and we will unlock onboarding manually."
            badge="Payment check"
          />
          <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
            <p className="text-sm text-foreground/75">
              This can happen if checkout took too long to return or the browser interrupted the redirect.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/get-started"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
              >
                Back to get started
              </Link>
              <Link
                href="/contact#schedule"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark"
              >
                Contact the office
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const amountText = (quote.amount_cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  })
  const nextLabel =
    quote.entry_path === "consultation"
      ? "Create your account to lock in your consultation details."
      : "Create your account so we can attach your paid deposit to your onboarding file."

  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-3xl space-y-6 px-4">
        <MarketingPageHeader
          title="Payment received"
          description={nextLabel}
          badge="Step complete"
        />

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> Confirmed
          </p>
          <p className="mt-3 text-sm text-emerald-900/85">
            {amountText} was received for your {quote.entry_path === "consultation" ? "consultation path" : "onboarding deposit"}.
          </p>
        </section>

        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Next step</h2>
          <p className="mt-2 text-sm text-foreground/70">
            Create your secure portal account to continue onboarding and keep everything tied to your payment record.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/signup?quote=${quote.quote_token}`}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
            >
              <CreditCard className="mr-2 h-4 w-4" />
              Continue to signup
            </Link>
            <Link
              href="/contact#schedule"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              Need help? Schedule a call
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}

