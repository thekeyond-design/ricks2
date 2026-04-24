import type { LucideIcon } from "lucide-react"

export function AdminPageHeader({
  title,
  description,
  badge,
}: {
  title: string
  description: string
  badge?: string
}) {
  return (
    <section className="rounded-2xl border border-navy/15 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
      {badge ? (
        <p className="mb-2 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide">
          {badge}
        </p>
      ) : null}
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-white/80">{description}</p>
    </section>
  )
}

export function AdminStatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value: number | string
}) {
  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="mb-1 flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-gold-pale text-navy">
          <Icon className="h-4 w-4" />
        </span>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      </div>
      <p className="text-2xl font-bold text-navy">{value}</p>
    </article>
  )
}

