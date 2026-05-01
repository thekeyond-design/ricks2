import Link from "next/link"
import { ListChecks, ArrowRight, X } from "lucide-react"

const checklist = [
  "Confirm your email link (if you have not already).",
  "Upload W-2s, 1099s, and other forms in the secure portal — not by regular email.",
  "Complete the organizer questions when you are ready — they speed review.",
  "Watch messages for any items your preparer requests.",
]

export function PortalOnboardingWelcome() {
  return (
    <section className="relative overflow-hidden rounded-2xl border-2 border-gold/50 bg-gradient-to-br from-gold-pale/80 to-white p-5 shadow-md md:p-6">
      <Link
        href="/portal/dashboard"
        className="absolute right-3 top-3 rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Dismiss welcome panel"
      >
        <X className="h-4 w-4" />
      </Link>
      <div className="flex items-start gap-3 pr-8">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold text-white">
          <ListChecks className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-bold text-navy">Your onboarding checklist</h2>
          <p className="mt-1 text-sm text-foreground/75">
            You are in the secure client portal. Use this list to get value quickly — your live timeline is always
            available on the status page.
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-foreground/85">
            {checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/portal/status"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark"
            >
              View timeline <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/portal/upload"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-navy/20 px-4 text-sm font-semibold text-navy hover:border-gold"
            >
              Upload documents
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
