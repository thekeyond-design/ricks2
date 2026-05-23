import Link from "next/link"
import { MessageSquare, Upload, Calendar, Sparkles } from "lucide-react"

type Props = {
  showUploadHighlight?: boolean
  /** Defaults to dashboard anchor where Latest update lives */
  latestUpdateHref?: string
}

export function PortalActionCtas({
  showUploadHighlight = false,
  latestUpdateHref = "/portal/dashboard#latest-update",
}: Props) {
  return (
    <nav
      aria-label="Portal quick actions"
      className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Link
        href={latestUpdateHref}
        className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium transition-colors hover:bg-muted/60"
      >
        <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        View latest update
      </Link>
      <Link
        href="/portal/upload"
        className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
          showUploadHighlight
            ? "border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/15"
            : "border-border bg-card hover:bg-muted/60"
        }`}
      >
        <Upload className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        Upload requested documents
      </Link>
      <Link
        href="/portal/messages"
        className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium transition-colors hover:bg-muted/60"
      >
        <MessageSquare className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        Message your advisor
      </Link>
      <Link
        href="/portal/schedule"
        className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium transition-colors hover:bg-muted/60"
      >
        <Calendar className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        Schedule review call
      </Link>
    </nav>
  )
}
