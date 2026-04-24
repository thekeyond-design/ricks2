import { ResetPasswordForm } from "./reset-password-form"

export const metadata = { title: "Set New Password" }

export default function ResetPasswordPage() {
  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy mb-1">Set a new password</h1>
        <p className="text-sm text-muted-foreground">
          Choose a strong password for your account.
        </p>
      </div>
      <ResetPasswordForm />
    </>
  )
}
