import Link from "next/link"

export function PortalAccountMissing() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-white px-6 py-10 text-center shadow-sm">
      <p className="text-sm font-semibold text-foreground">We couldn&apos;t open your client file</p>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
        Your login is valid, but there is no client record linked yet. Contact the office and we will connect your
        account, or continue new-client onboarding if you have not paid.
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link
          href="/contact#schedule"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark"
        >
          Contact the office
        </Link>
        <Link
          href="/get-started#discovery"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold"
        >
          New client onboarding
        </Link>
        <Link
          href="/portal/dashboard"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  )
}
