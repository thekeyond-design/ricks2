import Link from "next/link"
import { redirect, notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { LoginForm } from "@/app/(auth)/login/login-form"
import { getStaffConsoleSegment, staffAdminPage } from "@/lib/staff-console-path"
import { sanitizePostLoginPath } from "@/lib/safe-post-login-path"
import { getStaffAccessRole } from "@/lib/staff-access"

export const metadata = { title: "Staff sign in | Rick Accounting" }

export default async function StaffConsoleSignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ staffSegment: string }>
  searchParams: Promise<{ next?: string }>
}) {
  const { staffSegment } = await params
  let expected: string
  try {
    expected = getStaffConsoleSegment()
  } catch {
    notFound()
  }
  if (staffSegment !== expected) {
    notFound()
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const access = await getStaffAccessRole(supabase, user)
    if (access) {
      const sp = await searchParams
      const nextRaw = sp.next?.trim()
      const fallback = staffAdminPage("/dashboard")
      const dest =
        nextRaw?.startsWith("/") &&
        !nextRaw.startsWith("//") &&
        nextRaw.startsWith(`/console/${expected}/`)
          ? sanitizePostLoginPath(nextRaw)
          : fallback
      redirect(dest)
    }
  }

  const sp = await searchParams
  const nextRaw = sp.next?.trim()
  const fallback = staffAdminPage("/dashboard")
  const redirectTo =
    nextRaw?.startsWith("/") &&
    !nextRaw.startsWith("//") &&
    nextRaw.startsWith(`/console/${expected}/`)
      ? sanitizePostLoginPath(nextRaw)
      : fallback

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B1120] px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700/60 bg-[#0F172A] p-8 shadow-2xl">
        <div className="mb-6 flex justify-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-800/80 text-sm font-bold tracking-tight text-white">
            RA
          </div>
        </div>
        <h1 className="text-center font-display text-2xl font-normal text-white">Staff console</h1>
        <p className="mt-2 text-center text-sm text-slate-400">
          Use the private console URL you were given. This page is not linked from the public client flow.
        </p>
        <div className="mt-8">
          <LoginForm redirectTo={redirectTo} appearance="dark" />
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">
          <Link href="/login" className="font-semibold text-[#C4A574] hover:text-[#D4AF6A]">
            Client portal login
          </Link>
          {" · "}
          <Link href="/" className="underline underline-offset-2 hover:text-slate-300">
            Home
          </Link>
        </p>
        <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-500">
          Staff and admin access is assigned in the database — you cannot elevate privileges by signing up as a
          client.
        </p>
      </div>
    </div>
  )
}
