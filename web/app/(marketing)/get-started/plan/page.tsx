import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ClipboardList, Sparkles } from "lucide-react"
import { MarketingPageHeader } from "@/components/marketing/page-shell"
import { IntakePersistPanel } from "@/components/marketing/intake-persist-panel"
import { buildDiscoveryRundown, isDiscoveryKey } from "@/lib/discovery-rundown"
import { beginOnboardingCheckout } from "./actions"

export const metadata = { title: "Your tax checklist | Rick Accounting" }

const MAX_KEYS = 12

export default async function DiscoveryPlanPage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string }>
}) {
  const sp = await searchParams
  const raw = (sp.s ?? "").trim()
  if (!raw) notFound()

  const keys = raw
    .split(",")
    .map((k) => k.trim())
    .filter((k): k is string => Boolean(k))
    .filter(isDiscoveryKey)
    .slice(0, MAX_KEYS)

  if (keys.length === 0) notFound()

  const rundown = buildDiscoveryRundown(keys)
  const keysCsv = rundown.keys.join(",")
  const depositCents = Number.parseInt(process.env.STRIPE_ONBOARDING_DEPOSIT_CENTS ?? "19900", 10)
  const consultationCents = Number.parseInt(process.env.STRIPE_CONSULTATION_CENTS ?? "4900", 10)
  const depositLabel = Number.isFinite(depositCents) ? `$${(depositCents / 100).toFixed(0)}` : "$199"
  const consultationLabel = Number.isFinite(consultationCents) ? `$${(consultationCents / 100).toFixed(0)}` : "$49"

  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-3xl px-4 space-y-8">
        <Link
          href="/get-started#discovery"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Sound familiar
        </Link>

        <MarketingPageHeader
          title="Your personalized checklist"
          description="Based on what you told us sounds familiar — here's what to gather before we prepare your file. Exact forms vary; we'll confirm in the portal."
          badge="Smart intake"
        />

        <IntakePersistPanel situationKeys={rundown.keys} staffSummary={rundown.staffSummary} />

        <section className="rounded-2xl border bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold-pale text-navy">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-navy">Likely documents & topics</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {rundown.keys.length} situation{rundown.keys.length !== 1 ? "s" : ""} selected
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-sm text-foreground">
            {rundown.universal.map((line) => (
              <li key={line} className="flex gap-2">
                <span className="text-gold font-bold">·</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {rundown.blocks.map((block) => (
            <div key={block.heading} className="border-t border-border pt-5 first:border-t-0 first:pt-0">
              <h3 className="text-sm font-semibold text-foreground">{block.heading}</h3>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                {block.bullets.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span className="text-gold shrink-0">—</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-navy/15 bg-navy/5 p-6 space-y-3">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-navy">
            <Sparkles className="h-3.5 w-3.5" /> For your preparer (and future automation)
          </p>
          <p className="text-sm text-foreground leading-relaxed">
            After you create your portal account, paste the summary below into a secure message so staff can attach it
            to your file. Later, this path can feed onboarding automations.
          </p>
          <pre className="whitespace-pre-wrap rounded-lg border bg-white p-4 text-xs text-foreground leading-relaxed overflow-x-auto">
            {rundown.staffSummary}
          </pre>
        </section>

        <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Choose your next step</h2>
          <p className="mt-2 text-sm text-foreground/70">
            To begin work, choose a paid path below. You will accept terms in checkout and then continue to signup.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <form action={beginOnboardingCheckout} className="rounded-xl border border-gold/35 bg-gold-pale/30 p-4">
              <input type="hidden" name="mode" value="deposit" />
              <input type="hidden" name="keys" value={keysCsv} />
              <p className="text-xs font-semibold uppercase tracking-wide text-gold">Recommended</p>
              <h3 className="mt-1 text-base font-semibold text-navy">Start with onboarding deposit</h3>
              <p className="mt-2 text-sm text-foreground/75">
                Credited toward onboarding and preparation work after account creation.
              </p>
              <p className="mt-3 text-sm font-semibold text-navy">{depositLabel} deposit</p>
              <label className="mt-3 flex items-start gap-2 text-xs text-foreground/80">
                <input name="agree" type="checkbox" className="mt-0.5 h-4 w-4 rounded border-border" required />
                I agree to the engagement terms and understand this deposit secures onboarding work.
              </label>
              <button
                type="submit"
                className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-md bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
              >
                Pay deposit and continue
              </button>
            </form>

            <form action={beginOnboardingCheckout} className="rounded-xl border border-border bg-muted/20 p-4">
              <input type="hidden" name="mode" value="consultation" />
              <input type="hidden" name="keys" value={keysCsv} />
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Need help first?</p>
              <h3 className="mt-1 text-base font-semibold text-navy">Schedule a consultation</h3>
              <p className="mt-2 text-sm text-foreground/75">
                Lower-cost paid consult to review complexity and map your best filing path.
              </p>
              <p className="mt-3 text-sm font-semibold text-navy">{consultationLabel} consultation</p>
              <label className="mt-3 flex items-start gap-2 text-xs text-foreground/80">
                <input name="agree" type="checkbox" className="mt-0.5 h-4 w-4 rounded border-border" required />
                I agree to consultation terms and understand booking is confirmed after payment.
              </label>
              <button
                type="submit"
                className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-md border border-navy px-4 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
              >
                Pay and book consultation
              </button>
            </form>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Prefer to talk before checkout? <Link href="/contact#schedule" className="underline hover:text-foreground">Schedule a quick call.</Link>
          </p>
        </section>
      </div>
    </div>
  )
}
