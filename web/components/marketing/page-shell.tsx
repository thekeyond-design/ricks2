import type { LucideIcon } from "lucide-react"

export function MarketingPageHeader({
  title,
  description,
  badge,
}: {
  title: string
  description: string
  badge?: string
}) {
  return (
    <section className="rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-8 text-white shadow-lg">
      {badge ? (
        <p className="mb-3 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide">
          {badge}
        </p>
      ) : null}
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-white/80 leading-relaxed">{description}</p>
    </section>
  )
}

export function MarketingInfoCard({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon
  title: string
  description: string
}) {
  return (
    <article className="rounded-2xl border bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-md">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-pale text-navy">
        <Icon className="h-4 w-4" />
      </span>
      <h2 className="mt-3 text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{description}</p>
    </article>
  )
}

