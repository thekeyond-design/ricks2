import Link from "next/link"
import { Mail } from "lucide-react"

export const metadata = { title: "Check Your Email" }

export default function ConfirmPage() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xl">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold/10 mx-auto mb-5">
        <Mail className="w-7 h-7 text-gold" />
      </div>
      <h1 className="text-2xl font-bold text-navy mb-2">Check your email</h1>
      <p className="text-sm text-muted-foreground leading-relaxed mb-6">
        We sent a confirmation link to your email address.
        Click it to activate your account and access the portal.
      </p>
      <p className="text-xs text-muted-foreground mb-6">
        Didn&apos;t get it? Check your spam folder, or start onboarding again from the{" "}
        <Link href="/get-started#discovery" className="underline underline-offset-2 hover:text-navy">
          checklist
        </Link>{" "}
        if you need a fresh payment link.
      </p>
      <Link
        href="/login"
        className="inline-flex items-center justify-center rounded-lg border-2 border-navy px-6 py-2.5 text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
      >
        Back to sign in
      </Link>
    </div>
  )
}
