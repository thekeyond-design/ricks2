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
        <p>
          <span className="font-semibold text-navy">Returning client?</span> If you already created a portal account,
          just sign in here.
        </p>
        <p>
          <span className="font-semibold text-navy">New client?</span> Start with our guided checklist and we&apos;ll
          walk you through each step.
        </p>
        <p>
          <span className="font-semibold text-navy">Already a Rick client but new to portal?</span> Ask our office for
          a secure invite link so you don&apos;t pay twice.
        </p>
        <p className="text-center">
          <Link href="/get-started#discovery" className="font-semibold text-[#1B3D72] hover:text-gold transition-colors">
            New client checklist
          </Link>
          {" · "}
          <Link href="/existing-customer" className="font-semibold text-[#1B3D72] hover:text-gold transition-colors">
            Existing client portal invite
          </Link>
        </p>
        <p className="border-t border-[#e5dbc9] pt-2 text-center text-xs">
          <Link href="/staff" className="font-medium text-navy/60 hover:text-navy">
            Staff console →
          </Link>
        </p>
      </div>
    </>
  )
}
