import Link from "next/link"
import { redirect, notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { LoginForm } from "@/app/(auth)/login/login-form"
import { getStaffConsoleSegment, staffAdminPage } from "@/lib/staff-console-path"
import { sanitizePostLoginPath } from "@/lib/safe-post-login-path"

export const metadata = { title: "Staff sign in | Rick Accounting" }

function normalizeStaffRole(role: unknown): string | null {
  if (typeof role !== "string") return null
  const n = role.trim().toLowerCase()
  return n.length ? n : null
}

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
    const profileRes = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
    const profile = profileRes.data as { role: string } | null
    const metadataRole = user.user_metadata?.role ?? user.app_metadata?.role
    const effective = normalizeStaffRole(profile?.role) ?? normalizeStaffRole(metadataRole)
    if (effective === "staff" || effective === "admin") {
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
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-navy">Staff console</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Use the private console URL you were given. This page is not linked from the public client flow.
        </p>
        <div className="mt-6">
          <LoginForm redirectTo={redirectTo} />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/login" className="font-semibold text-navy hover:text-gold">
            Client portal login
          </Link>
          {" · "}
          <Link href="/" className="underline underline-offset-2">
            Home
          </Link>
        </p>
        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          Staff and admin access is assigned in the database — you cannot elevate privileges by signing up as a
          client.
        </p>
      </div>
    </div>
  )
}
