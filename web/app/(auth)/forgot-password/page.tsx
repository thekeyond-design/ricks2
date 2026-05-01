import Link from "next/link"
import { ForgotPasswordForm } from "./forgot-password-form"

export const metadata = { title: "Reset Password" }

export default function ForgotPasswordPage() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy mb-1">Reset your password</h1>
        <p className="text-sm text-muted-foreground">
          Enter your email and we'll send a reset link. It expires in 1 hour.
        </p>
      </div>

      <ForgotPasswordForm />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remember it?{" "}
        <Link href="/login" className="font-semibold text-navy hover:text-gold transition-colors">
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
