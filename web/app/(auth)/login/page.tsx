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

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New client?{" "}
        <Link href="/signup" className="font-semibold text-navy hover:text-gold transition-colors">
          Create an account
        </Link>
      </p>
    </>
  )
}
