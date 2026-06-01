import Link from "next/link"
import { Mail, Phone } from "lucide-react"
import { ExistingCustomerRequestForm } from "@/components/marketing/existing-customer-request-form"

export const metadata = {
  title: "Existing clients | Portal access",
  description: "How established Rick Accounting clients get a secure portal account.",
}

export default function ExistingCustomerPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="font-display text-3xl font-normal text-navy">Already a client?</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        If you already work with our office, you don&apos;t need to pay again through the new-client checklist just to
        use the portal. Submit the email we have on file — we&apos;ll verify your account and send a{" "}
        <strong className="text-foreground">one-time secure signup link</strong> after approval.
      </p>

      <ol className="mt-8 list-decimal space-y-4 pl-5 text-sm text-foreground">
        <li>
          <span className="font-medium">Submit your request</span> — use the form below with the email on file with our
          office.
        </li>
        <li>
          <span className="font-medium">We review your file</span> — Rick&apos;s team approves or follows up if we
          can&apos;t match your email.
        </li>
        <li>
          <span className="font-medium">Watch your inbox</span> — after approval, we&apos;ll send the invite. Use that
          exact address when you create your password.
        </li>
      </ol>

      <div className="mt-8">
        <ExistingCustomerRequestForm />
      </div>

      <div className="mt-8 flex flex-col gap-3 rounded-xl border border-border bg-muted/30 px-4 py-4 text-sm">
        <Link
          href="/contact"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-white px-4 py-2.5 font-semibold text-foreground hover:border-gold"
        >
          <Phone className="h-4 w-4" />
          Prefer to call? Contact the office
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-white px-4 py-2.5 font-semibold text-foreground hover:border-gold"
        >
          <Mail className="h-4 w-4" />
          I already have portal access — sign in
        </Link>
        <p className="text-center text-xs text-muted-foreground">
          Brand-new clients:{" "}
          <Link href="/get-started#discovery" className="font-semibold text-navy underline underline-offset-2">
            Start here (checklist &amp; payment)
          </Link>
        </p>
      </div>
    </div>
  )
}
