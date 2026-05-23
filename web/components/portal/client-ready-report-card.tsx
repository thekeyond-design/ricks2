import type { ClientApprovedArtifact } from "@/lib/portal/approved-agent-update"

type Props = {
  artifacts: ClientApprovedArtifact[]
}

const FORMAT_LABEL: Record<string, string> = {
  csv: "Spreadsheet",
  markdown: "Summary document",
  text: "Text report",
}

export function ClientReadyReportCard({ artifacts }: Props) {
  if (artifacts.length === 0) return null

  return (
    <section
      className="rounded-xl border border-border bg-card p-6 shadow-sm"
      aria-labelledby="client-report-heading"
    >
      <h2 id="client-report-heading" className="text-lg font-semibold tracking-tight">
        Your client-ready report
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        These files were prepared for you after your advisor reviewed and approved the co-pilot
        output.
      </p>
      <ul className="mt-4 space-y-2">
        {artifacts.map((a) => (
          <li key={a.id}>
            <a
              href={`/api/client/export-artifact/${a.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-4 py-3 text-sm transition-colors hover:bg-muted/60"
            >
              <span className="font-medium">{a.file_name}</span>
              <span className="text-xs text-muted-foreground">
                {FORMAT_LABEL[a.format] ?? "Download"} ·{" "}
                {new Date(a.created_at).toLocaleDateString()}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Drafts are internal until your advisor approval. Only approved reports appear here.
      </p>
    </section>
  )
}
