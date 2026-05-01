import Link from "next/link"
import { ArrowRight, FileText, CreditCard, Lock } from "lucide-react"

export function HomeJourneyStrip() {
  return (
    <section className="border-b border-border bg-navy/5 py-6 md:py-7">
      <div className="container mx-auto max-w-6xl px-4">
        <p className="text-center text-xs font-semibold uppercase tracking-wide text-gold">How this works</p>
        <h2 className="mt-1 text-center font-display text-xl text-navy md:text-2xl">
          Quote → Deposit / Consult → Secure portal
        </h2>
        <div className="mx-auto mt-5 flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-stretch sm:justify-center sm:gap-2">
          <div className="flex flex-1 flex-col items-center rounded-xl border border-border bg-white px-4 py-3 text-center shadow-sm">
            <FileText className="h-4 w-4 text-gold" aria-hidden />
            <p className="mt-1.5 text-xs font-bold text-navy">Quote</p>
            <p className="text-[10px] text-muted-foreground">Tailored discovery</p>
          </div>
          <div className="hidden items-center justify-center sm:flex" aria-hidden>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex flex-1 flex-col items-center rounded-xl border border-border bg-white px-4 py-3 text-center shadow-sm">
            <CreditCard className="h-4 w-4 text-gold" aria-hidden />
            <p className="mt-1.5 text-xs font-bold text-navy">Deposit or consult</p>
            <p className="text-[10px] text-muted-foreground">Secure checkout</p>
          </div>
          <div className="hidden items-center justify-center sm:flex" aria-hidden>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex flex-1 flex-col items-center rounded-xl border border-border bg-white px-4 py-3 text-center shadow-sm">
            <Lock className="h-4 w-4 text-gold" aria-hidden />
            <p className="mt-1.5 text-xs font-bold text-navy">Secure portal</p>
            <p className="text-[10px] text-muted-foreground">Upload &amp; messages</p>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Start with a tailored checklist, then pay to open your file.{" "}
          <Link href="/get-started#discovery" className="font-semibold text-gold hover:underline">
            Get started
          </Link>
        </p>
      </div>
    </section>
  )
}
