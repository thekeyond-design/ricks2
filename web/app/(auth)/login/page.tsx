import Link from "next/link"
import { sanitizePostLoginPath } from "@/lib/safe-post-login-path"
import { LoginForm } from "./login-form"

export const metadata = { title: "Sign In" }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; error?: string }>
}) {
  const { redirect: redirectRaw } = await searchParams
  const redirectTo = redirectRaw?.trim() ? sanitizePostLoginPath(redirectRaw) : undefined

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy mb-1">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to your secure client portal.
        </p>
      </div>

      <LoginForm redirectTo={redirectTo} />

      <div className="mt-6 space-y-3 rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
        <p>
          <span className="font-semibold text-foreground">Returning client?</span> Signing in does not require a new
          payment — use the email and password for your portal.
        </p>
        <p>
          <span className="font-semibold text-foreground">New client?</span> Use the checklist, pay through Stripe, then
          create your account from the payment confirmation page — not from here.
        </p>
        <p className="text-center">
          <Link href="/get-started#discovery" className="font-semibold text-navy hover:text-gold transition-colors">
            Start onboarding (checklist &amp; payment)
          </Link>
          {" · "}
          <Link href="/contact#schedule" className="font-semibold text-navy hover:text-gold transition-colors">
            Schedule a call
          </Link>
        </p>
        <p className="text-center pt-2 border-t border-border/60">
          <Link href="/staff" className="text-xs font-medium text-muted-foreground hover:text-navy">
            Are you staff? Internal console access →
          </Link>
        </p>
      </div>
    </>
  )
}
