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
            <h1 className="text-2xl font-bold text-navy mb-1">This invite link needs a refresh</h1>
            <p className="text-sm text-muted-foreground">
              No problem. This can happen if the link expired or was already used. Contact the office and we&apos;ll send
              a fresh one right away.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              href="/existing-customer#request"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold"
            >
              Request existing client access
            </Link>
            <Link
              href="/get-started#discovery"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
            >
              New client? Start here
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
            address where you received this link.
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
          <h1 className="text-2xl font-bold text-navy mb-1">Choose the right path</h1>
          <p className="text-sm text-muted-foreground">
            Pick the option below that matches you and we&apos;ll guide you step-by-step.
          </p>
        </div>
        <div className="grid gap-3">
          <div className="rounded-xl border border-border bg-[#fdf7ec] px-4 py-4 text-sm text-foreground/85">
            <p className="font-medium text-foreground">I already have a portal account</p>
            <p className="mt-1">Use your existing email and password to sign in.</p>
            <Link href="/login" className="mt-3 inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold">
              Sign in
            </Link>
          </div>
          <div className="rounded-xl border border-border bg-[#fdf7ec] px-4 py-4 text-sm text-foreground/85">
            <p className="font-medium text-foreground">I&apos;m a brand-new client</p>
            <p className="mt-1">
              Start the checklist first. After payment, you&apos;ll get a personal signup link.
            </p>
            <Link href="/get-started#discovery" className="mt-3 inline-flex h-10 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90">
              Start new client checklist
            </Link>
          </div>
          <div className="rounded-xl border border-border bg-[#fdf7ec] px-4 py-4 text-sm text-foreground/85">
            <p className="font-medium text-foreground">I&apos;m already a Rick client (new to portal)</p>
            <p className="mt-1">
              Submit your email for review. After we confirm your file, we&apos;ll send a secure invite link.
            </p>
            <Link href="/existing-customer#request" className="mt-3 inline-flex h-10 items-center justify-center rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-gold">
              Request portal access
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
