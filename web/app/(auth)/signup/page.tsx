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

  return (
    <>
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
    </>
  )
}
