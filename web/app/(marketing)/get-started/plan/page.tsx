import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ClipboardList, Sparkles } from "lucide-react"
import { MarketingPageHeader } from "@/components/marketing/page-shell"
import { IntakePersistPanel } from "@/components/marketing/intake-persist-panel"
import { buildDiscoveryRundown, isDiscoveryKey } from "@/lib/discovery-rundown"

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

  return (
    <div className="bg-background py-16">
      <div className="container mx-auto max-w-3xl px-4 space-y-8">
        <Link
          href="/#discovery"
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

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90"
          >
            Create portal account
          </Link>
          <Link
            href="/contact#schedule"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:border-gold hover:text-gold"
          >
            Talk to the office first
          </Link>
        </div>
      </div>
    </div>
  )
}
