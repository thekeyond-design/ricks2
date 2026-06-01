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
      <div className="rounded-2xl border border-[#e5dbc9] bg-white p-8 shadow-xl">
        <div className="mb-6 flex justify-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d5c8b2] bg-[#f8efe0] text-sm font-bold tracking-tight text-navy">
            RA
          </div>
        </div>
        <h1 className="text-center font-display text-3xl font-normal tracking-tight text-navy">Welcome back</h1>
        <p className="mt-2 text-center text-sm text-navy/65">
          Sign in to your secure client portal.
        </p>

        <div className="mt-8">
          <LoginForm redirectTo={redirectTo} />
        </div>
      </div>

      <div className="mt-6 space-y-3 rounded-xl border border-[#e5dbc9] bg-[#fdf7ec] px-4 py-3 text-sm text-navy/70">
        <p className="font-semibold text-navy">Need portal access?</p>
        <div className="grid gap-2">
          <Link
            href="/signup"
            className="rounded-lg border border-[#d8ccb8] bg-white px-3 py-2 text-xs font-semibold text-[#1B3D72] transition-colors hover:border-gold hover:text-gold"
          >
            Create account
          </Link>
          <Link
            href="/existing-customer#request"
            className="rounded-lg border border-[#d8ccb8] bg-white px-3 py-2 text-xs font-semibold text-[#1B3D72] transition-colors hover:border-gold hover:text-gold"
          >
            Existing client — request access
          </Link>
          <Link
            href="/get-started#discovery"
            className="rounded-lg border border-[#d8ccb8] bg-white px-3 py-2 text-xs font-semibold text-[#1B3D72] transition-colors hover:border-gold hover:text-gold"
          >
            New client checklist
          </Link>
        </div>
        <p className="border-t border-[#e5dbc9] pt-2 text-center text-xs">
          <Link href="/staff" className="font-medium text-navy/60 hover:text-navy">
            Staff console →
          </Link>
        </p>
      </div>
    </>
  )
}
