import type { ComponentProps, ReactNode } from "react"
import { Bot, User } from "lucide-react"
import { cn } from "@/lib/utils"

export function Tabular({ className, ...props }: ComponentProps<"span">) {
  return <span {...props} className={cn("tabular-nums", className)} />
}

export function StatusDotLabel({
  dotClassName,
  softBgClassName,
  className,
  children,
}: {
  dotClassName: string
  softBgClassName?: string
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium",
        softBgClassName,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClassName)} aria-hidden />
      {children}
    </span>
  )
}

export function ActorAvatar({
  variant,
  label,
  className,
}: {
  variant: "human" | "agent"
  label: string
  className?: string
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 min-w-0", className)}>
      {variant === "agent" ? (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200/90 bg-gradient-to-br from-slate-100 to-slate-50 shadow-[0_1px_0_rgba(0,0,0,0.04)]"
          aria-hidden
        >
          <Bot className="h-3.5 w-3.5 text-slate-600" strokeWidth={1.75} />
        </span>
      ) : (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-amber-200/60 bg-gradient-to-br from-amber-50/90 to-white shadow-[0_1px_0_rgba(0,0,0,0.03)]"
          aria-hidden
        >
          <User className="h-3.5 w-3.5 text-amber-900/55" strokeWidth={1.75} />
        </span>
      )}
      <span className="truncate text-xs text-slate-600">{label}</span>
    </span>
  )
}
