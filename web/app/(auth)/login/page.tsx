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
      <div className="rounded-2xl border border-slate-700/60 bg-[#0F172A] p-8 shadow-xl">
        <div className="mb-6 flex justify-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-800/80 text-sm font-bold tracking-tight text-white">
            RA
          </div>
        </div>
        <h1 className="text-center font-display text-3xl font-normal tracking-tight text-white">Welcome back</h1>
        <p className="mt-2 text-center text-sm text-slate-400">
          Sign in to your secure client portal.
        </p>

        <div className="mt-8">
          <LoginForm redirectTo={redirectTo} appearance="dark" />
        </div>
      </div>

      <div className="mt-6 space-y-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3 text-sm text-slate-400">
        <p>
          <span className="font-semibold text-slate-200">Returning client?</span> Signing in does not require a new
          payment — use the email and password for your portal.
        </p>
        <p>
          <span className="font-semibold text-slate-200">New client?</span> Use the checklist, pay through Stripe, then
          create your account from the payment confirmation page — not from here.
        </p>
        <p className="text-center">
          <Link href="/get-started#discovery" className="font-semibold text-[#C4A574] hover:text-[#D4AF6A] transition-colors">
            Start onboarding (checklist &amp; payment)
          </Link>
          {" · "}
          <Link href="/contact#schedule" className="font-semibold text-[#C4A574] hover:text-[#D4AF6A] transition-colors">
            Schedule a call
          </Link>
        </p>
        <p className="border-t border-slate-700/60 pt-2 text-center text-xs">
          <Link href="/existing-customer" className="font-medium text-slate-400 hover:text-slate-200">
            Already our client? Portal signup without paying online →
          </Link>
          <span className="mx-2 text-slate-600">·</span>
          <Link href="/staff" className="font-medium text-slate-500 hover:text-slate-300">
            Staff console →
          </Link>
        </p>
      </div>
    </>
  )
}
