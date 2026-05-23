import Link from "next/link"
import type { ClientApprovedUpdate } from "@/lib/portal/approved-agent-update"

function formatApprovedWhen(iso: string): string {
  const d = new Date(iso)
  const now = Date.now()
  const diffMs = now - d.getTime()
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`
  const hours = Math.floor(mins / 60)
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"} ago`
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

type Props = {
  update: ClientApprovedUpdate | null
  needsUpload?: boolean
}

export function PortalLatestUpdateCard({ update, needsUpload = false }: Props) {
  if (!update) {
    return (
      <section
        id="latest-update"
        className="rounded-xl border border-border bg-card p-6 shadow-sm"
        aria-labelledby="latest-update-heading"
      >
        <h2 id="latest-update-heading" className="text-lg font-semibold tracking-tight">
          Latest update
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          When your advisor approves a review, a plain-language summary will appear here. You will
          also receive it in your secure message thread.
        </p>
        {needsUpload ? (
          <p className="mt-3 text-sm text-amber-800 dark:text-amber-200">
            We still need documents or information from you. Use{" "}
            <Link href="/portal/upload" className="font-medium underline underline-offset-2">
              Upload documents
            </Link>{" "}
            to send what was requested.
          </p>
        ) : null}
        <p className="mt-4 text-xs text-muted-foreground">
          Drafts are internal until your advisor approves them for your portal.
        </p>
      </section>
    )
  }

  const when = formatApprovedWhen(update.approvedAt)

  return (
    <section
      id="latest-update"
      className="rounded-xl border border-border bg-card p-6 shadow-sm"
      aria-labelledby="latest-update-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id="latest-update-heading" className="text-lg font-semibold tracking-tight">
          Latest update
        </h2>
        <time
          dateTime={update.approvedAt}
          className="text-xs text-muted-foreground"
        >
          Approved {when}
        </time>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{update.message}</p>
      {update.steps.length > 0 ? (
        <div className="mt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Suggested next steps
          </p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
            {update.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {needsUpload ? (
        <p className="mt-4 text-sm text-amber-800 dark:text-amber-200">
          Your advisor also requested additional items.{" "}
          <Link href="/portal/upload" className="font-medium underline underline-offset-2">
            Upload documents
          </Link>
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/portal/messages"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Open message thread
        </Link>
        <Link
          href="/portal/status"
          className="inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted/60"
        >
          View full status
        </Link>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Drafts are internal until your advisor approves them for your portal.
      </p>
    </section>
  )
}
