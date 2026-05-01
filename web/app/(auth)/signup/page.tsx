import Link from "next/link"
import { SignupForm } from "./signup-form"

export const metadata = { title: "Create Account" }

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ quote?: string }>
}) {
  const sp = await searchParams
  const quoteToken = sp.quote?.trim() || undefined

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
