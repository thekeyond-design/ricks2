import type { LucideIcon } from "lucide-react"

export function AdminPageHeader({
  title,
  description,
  badge,
  icon: TitleIcon,
}: {
  title: string
  description: string
  badge?: string
  /** Optional mark to the left of the title stack (e.g. settings / operations). */
  icon?: LucideIcon
}) {
  return (
    <section className="border-b border-[#E5E7EB] pb-5">
      {badge ? (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          {badge}
        </p>
      ) : null}
      <div className="flex items-start gap-3">
        {TitleIcon ? (
          <span
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200/90 bg-gradient-to-br from-slate-100/90 to-slate-50 text-slate-600 shadow-[0_1px_0_rgba(0,0,0,0.04)]"
            aria-hidden
          >
            <TitleIcon className="h-5 w-5" strokeWidth={1.5} />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{description}</p>
        </div>
      </div>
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
    <article className="rounded-xl border border-[#F3F4F6] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
      <div className="mb-2 flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Icon className="h-4 w-4" />
        </span>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      </div>
      <p className="text-4xl font-semibold tabular-nums leading-none text-slate-800">{value}</p>
    </article>
  )
}

