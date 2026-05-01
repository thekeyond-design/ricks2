import Link from "next/link"
import { Mail, Phone } from "lucide-react"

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
        use the portal. We&apos;ll send you a <strong className="text-foreground">one-time secure link</strong> by
        email after we confirm your account in our files.
      </p>

      <ol className="mt-8 list-decimal space-y-4 pl-5 text-sm text-foreground">
        <li>
          <span className="font-medium">Contact the office</span> — call or email and ask for{" "}
          <strong>client portal access</strong>. We&apos;ll match you to your file.
        </li>
        <li>
          <span className="font-medium">Watch your inbox</span> — we&apos;ll send an invite to the email we have on
          record. Use that exact address when you create your password.
        </li>
        <li>
          <span className="font-medium">Open the link</span> — it takes you to signup with the invite already applied.
        </li>
      </ol>

      <div className="mt-10 flex flex-col gap-3 rounded-xl border border-border bg-muted/30 px-4 py-4 text-sm">
        <Link
          href="/contact"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 font-semibold text-white hover:bg-navy-dark"
        >
          <Phone className="h-4 w-4" />
          Contact the office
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
