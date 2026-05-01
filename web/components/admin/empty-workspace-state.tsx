import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type EmptyWorkspaceStateProps = {
  icon: LucideIcon
  title: string
  subtitle: string
  actionHref?: string
  actionLabel?: string
  className?: string
}

export function EmptyWorkspaceState({
  icon: Icon,
  title,
  subtitle,
  actionHref,
  actionLabel,
  className,
}: EmptyWorkspaceStateProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-6 py-12 text-center",
        className
      )}
    >
      {/* Faint drafting-grid texture to keep empty areas intentional. */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(100,116,139,0.2) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      <div className="relative mx-auto max-w-xl">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-200/55 text-slate-500">
          <Icon className="h-6 w-6" />
        </span>
        <p className="mt-4 text-lg font-semibold text-slate-900">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">{subtitle}</p>
        {actionHref && actionLabel ? (
          <div className="mt-5">
            <Link
              href={actionHref}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D4AF6A]/50 bg-gradient-to-b from-white to-amber-50/40 px-4 text-sm font-semibold text-slate-900 shadow-[0_0_24px_rgba(212,175,106,0.28)] transition-[box-shadow,transform] duration-200 hover:shadow-[0_0_32px_rgba(212,175,106,0.4)] hover:-translate-y-0.5"
            >
              {actionLabel}
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  )
}
