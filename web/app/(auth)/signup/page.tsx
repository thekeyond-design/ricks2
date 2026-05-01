import Link from "next/link"
import { SignupForm } from "./signup-form"
import { isExistingCustomerInviteTokenActive } from "@/lib/existing-customer-invite"

export const metadata = { title: "Create Account" }

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ quote?: string; ec?: string }>
}) {
  const sp = await searchParams
  const quoteToken = sp.quote?.trim() || undefined
  const ecRaw = sp.ec?.trim() || undefined

  if (ecRaw) {
    const formatOk = /^[a-f0-9]{64}$/i.test(ecRaw)
    const active = formatOk ? await isExistingCustomerInviteTokenActive(ecRaw) : false
    if (!active) {
      return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xl">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-navy mb-1">Invite link isn&apos;t valid</h1>
            <p className="text-sm text-muted-foreground">
              This signup link may have expired, already been used, or the address may be wrong. Ask the office for a
              fresh invite, or use the new-client path if you&apos;re starting services for the first time online.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              href="/existing-customer"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold"
            >
              How existing clients get access
            </Link>
            <Link
              href="/get-started#discovery"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
            >
              New client — checklist &amp; payment
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-muted-foreground hover:text-foreground"
            >
              Sign in instead
            </Link>
          </div>
        </div>
      )
    }

    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-navy mb-1">Create your account</h1>
          <p className="text-sm text-muted-foreground">
            You&apos;re using an <strong className="text-foreground">existing-client invite</strong>. Use the same email
            the office sent this link to.
          </p>
        </div>

        <SignupForm existingCustomerToken={ecRaw} />

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-navy hover:text-gold transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    )
  }

  if (!quoteToken) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-navy mb-1">Create your account</h1>
          <p className="text-sm text-muted-foreground">
            New accounts open after a completed onboarding payment so your file stays tied to the right record.
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950 space-y-3">
          <p className="font-medium text-foreground">You need the link from after checkout</p>
          <p className="text-foreground/85">
            Go through the Sound Familiar checklist, pay the deposit or consultation, then use{" "}
            <strong className="text-foreground">Continue to signup</strong> on the confirmation page — that link
            includes your payment reference.
          </p>
          <p className="text-foreground/85 border-t border-amber-200/80 pt-3">
            <strong className="text-foreground">Already a client of the firm?</strong> You don&apos;t pay again online
            just to use the portal.{" "}
            <Link href="/existing-customer" className="font-semibold text-navy underline underline-offset-2">
              Get an invite from the office →
            </Link>
          </p>
          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
            <Link
              href="/get-started#discovery"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
            >
              Start checklist &amp; payment
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold"
            >
              I already have an account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy mb-1">Create your account</h1>
        <p className="text-sm text-muted-foreground">
          Set up your secure client portal in under 2 minutes.
        </p>
      </div>

      <SignupForm quoteToken={quoteToken} />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-navy hover:text-gold transition-colors">
          Sign in
        </Link>
      </p>
    </div>
  )
}
