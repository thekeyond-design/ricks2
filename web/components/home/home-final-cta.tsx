import Link from "next/link"

export function HomeFinalCta() {
  return (
    <section className="border-t border-border bg-background py-14 md:py-16">
      <div className="container mx-auto max-w-3xl px-4 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold-pale px-4 py-1.5 text-xs font-semibold tracking-wide text-gold uppercase">
          Ready when you are
        </div>
        <h2 className="mb-4 font-display text-4xl leading-tight text-navy sm:text-5xl">
          Let's get your taxes<br />
          <em className="text-gold">handled right.</em>
        </h2>
        <p className="mx-auto mb-8 max-w-lg text-base leading-relaxed text-foreground/60">
          Start securely from your phone, book a consultation, or call us directly.
        </p>

        <div className="mb-6 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/get-started"
            className="inline-flex h-12 items-center justify-center rounded-md bg-gold px-8 text-base font-semibold text-white shadow-md hover:bg-gold-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
          >
            Start my return
          </Link>
          <Link
            href="/contact#schedule"
            className="inline-flex h-12 items-center justify-center rounded-md border-2 border-navy px-8 text-base font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
          >
            Book a consultation
          </Link>
        </div>

        <p className="text-sm text-muted-foreground">
          114 National Highway · Thomasville, NC 27360 · Established 1994
        </p>
      </div>
    </section>
  )
}
