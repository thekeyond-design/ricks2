import Link from "next/link"
import { Shield, MapPin, Wifi, Calendar, ExternalLink } from "lucide-react"
import type { TaxSeasonPhase, TaxSeasonPublicContext } from "@/lib/tax-season"

export function Hero({ season }: { season: TaxSeasonPublicContext }) {
  const previewYear = season.filingReturnYear

  return (
    <section className="relative flex min-h-[72vh] items-center overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 -right-32 h-[600px] w-[600px] rounded-full bg-navy opacity-[0.05]" />
        <div className="absolute bottom-0 left-0 h-[360px] w-[360px] rounded-full bg-gold opacity-[0.05] blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(200,130,26,0.10),transparent_35%)]" />
        <div className="absolute top-0 left-0 right-0 h-1 bg-gold" />
      </div>

      <div className="container mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:py-16 lg:grid-cols-[1fr_420px] lg:gap-10">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold-pale px-4 py-1.5 text-xs font-semibold tracking-wide text-gold uppercase">
              Serving Davidson County Since 1994
            </div>
            <div className="inline-flex items-center rounded-full border border-navy/15 bg-white px-3 py-1.5 text-[11px] font-semibold text-navy">
              {season.heroTagline}
            </div>
          </div>

          <h1 className="mb-5 font-display text-5xl leading-[1.05] text-navy sm:text-6xl lg:text-7xl">
            Tax stress<br />
            <em className="not-italic text-gold">ends here.</em>
          </h1>

          <p className="mb-7 max-w-xl text-base leading-relaxed text-foreground/70 md:text-lg">
            Davidson County tax, bookkeeping, and payroll support with a secure paperless workflow.
          </p>

          <div className="mb-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/get-started"
              className="inline-flex h-12 items-center justify-center rounded-md bg-gold px-7 text-sm font-semibold text-white shadow-sm hover:bg-gold-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              Start Your Return
            </Link>
            <Link
              href="/contact#schedule"
              className="inline-flex h-12 items-center justify-center rounded-md border-2 border-navy px-7 text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2"
            >
              Book a Consultation
            </Link>
          </div>
          <p className="mb-8 text-xs text-foreground/60">
            Need direct federal resources?{" "}
            <a
              href="https://www.irs.gov/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-navy hover:text-gold"
            >
              Visit IRS.gov <ExternalLink className="h-3 w-3" />
            </a>
          </p>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-sm text-foreground/60">
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border/80 bg-white/70 px-3">
              <Shield className="w-4 h-4 text-gold shrink-0" />
              Secure document portal
            </span>
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border/80 bg-white/70 px-3">
              <MapPin className="w-4 h-4 text-gold shrink-0" />
              Thomasville, NC office
            </span>
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border/80 bg-white/70 px-3">
              <Wifi className="w-4 h-4 text-gold shrink-0" />
              Full remote service
            </span>
          </div>
        </div>

        <div className="relative hidden lg:flex flex-col items-center justify-center">
          <PortalPreviewCard previewYear={previewYear} phase={season.phase} />
        </div>
      </div>
    </section>
  )
}

function PortalPreviewCard({ previewYear, phase }: { previewYear: number; phase: TaxSeasonPhase }) {
  const stages = [
    { key: "received", label: "Documents Received", done: true },
    { key: "in_review", label: "In Review", done: true },
    { key: "ready_to_sign", label: "Ready to Sign", active: true },
    { key: "filed", label: "Filed", done: false },
  ]

  const phaseHint =
    phase === "extension_season"
      ? "Example status — extension clients follow the same secure steps."
      : phase === "deadline_week"
        ? "Illustrative — deadline week is a busy intake window in the portal."
        : phase === "year_end"
          ? "Illustrative — your actual stages appear in the portal."
          : "Illustrative — your preparer sets real milestones."

  return (
    <div className="relative w-full max-w-sm">
      <div className="absolute -top-6 -right-4 z-10 flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 shadow-lg text-xs font-medium text-foreground animate-in slide-in-from-right-4 duration-700">
        <span className="flex h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
        W-2 uploaded successfully
      </div>

      <div className="rounded-2xl border border-border bg-white shadow-xl overflow-hidden">
        <div className="bg-navy px-5 py-4">
          <p className="text-xs font-semibold text-white/60 uppercase tracking-wide mb-0.5">Your {previewYear} return</p>
          <p className="text-white font-semibold">Individual tax preparation</p>
          <p className="text-[10px] text-white/55 mt-1.5 leading-snug">{phaseHint}</p>
        </div>

        <div className="px-5 py-5 space-y-3">
          {stages.map((stage, i) => (
            <div key={stage.key} className="flex items-center gap-3">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors
                ${stage.done ? "bg-navy text-white" : stage.active ? "bg-gold text-white ring-4 ring-gold/20" : "border-2 border-border text-muted-foreground"}`}
              >
                {stage.done ? "✓" : i + 1}
              </div>

              <div className="flex-1">
                <p
                  className={`text-sm font-medium leading-none mb-0.5
                  ${stage.active ? "text-foreground" : stage.done ? "text-foreground" : "text-muted-foreground"}`}
                >
                  {stage.label}
                </p>
                {stage.active && <p className="text-xs text-gold font-medium">Action needed</p>}
              </div>

              {stage.active && (
                <span className="rounded-full bg-gold/10 px-2.5 py-0.5 text-xs font-semibold text-gold">Now</span>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-border bg-muted/30 px-5 py-3 flex items-center gap-2">
          <Shield className="w-3 h-3 text-muted-foreground shrink-0" />
          <p className="text-xs text-muted-foreground">Documents are encrypted and never shared by email.</p>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-6 z-10 flex items-center gap-2.5 rounded-xl border border-border bg-white px-4 py-3 shadow-lg text-xs animate-in slide-in-from-left-4 duration-700 delay-300">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy/10 shrink-0">
          <Calendar className="w-4 h-4 text-navy" />
        </div>
        <div>
          <p className="font-semibold text-foreground text-xs">Appointment confirmed</p>
          <p className="text-muted-foreground">Virtual review — 2:00 PM</p>
        </div>
      </div>
    </div>
  )
}
