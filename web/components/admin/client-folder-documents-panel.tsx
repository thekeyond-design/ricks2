"use client"

import { FileText, AlertCircle, PanelRightOpen } from "lucide-react"
import { DocumentDownloadButton } from "@/components/admin/document-download-button"
import { AutoSubmitSelect } from "@/components/admin/auto-submit-select"
import { updateDocumentScanStatus, assignDocumentToReturn } from "@/app/(admin)/console/[staffSegment]/admin/clients/[clientId]/document-actions"
import { useClientFolderPreview } from "@/components/admin/client-digital-folder"
import { DOCUMENT_PURPOSE_LABELS, type DocumentPurpose } from "@/lib/document-purpose"

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const SCAN_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "Processing", color: "bg-muted text-muted-foreground" },
  clean: { label: "Received", color: "bg-emerald-50 text-emerald-700" },
  flagged: { label: "Review needed", color: "bg-red-50 text-red-700" },
}

export function ClientFolderDocumentsPanel({
  clientId,
  documents,
  returns,
  serviceLabels,
}: {
  clientId: string
  documents: {
    id: string
    file_name: string
    file_size: number
    mime_type: string
    scan_status: string
    document_purpose?: string | null
    tax_return_id: string | null
    created_at: string
  }[]
  returns: { id: string; tax_year: number; service_type: string }[]
  serviceLabels: Record<string, string>
}) {
  const { openPreview } = useClientFolderPreview()

  if (documents.length === 0) {
    return (
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
          <FileText className="h-4 w-4 text-muted-foreground" /> Uploaded Documents
        </h2>
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <AlertCircle className="mx-auto mb-2 h-6 w-6 text-amber-500" />
          <p className="text-sm font-medium text-foreground">No documents uploaded yet</p>
          <p className="mt-1 text-xs text-muted-foreground">Client has not submitted any files.</p>
        </div>
      </section>
    )
  }

  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
        <FileText className="h-4 w-4 text-muted-foreground" /> Uploaded Documents
      </h2>
      <div className="divide-y rounded-xl border bg-white shadow-sm">
        {documents.map((doc) => {
          const badge = SCAN_LABELS[doc.scan_status] ?? SCAN_LABELS.pending
          return (
            <div
              key={doc.id}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex min-w-0 gap-3">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{doc.file_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(doc.file_size)}
                    {doc.document_purpose && DOCUMENT_PURPOSE_LABELS[doc.document_purpose as DocumentPurpose]
                      ? ` · ${DOCUMENT_PURPOSE_LABELS[doc.document_purpose as DocumentPurpose]}`
                      : ""}{" "}
                    ·{" "}
                    {new Date(doc.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() =>
                    openPreview({ id: doc.id, fileName: doc.file_name, mime: doc.mime_type || null })
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <PanelRightOpen className="h-3.5 w-3.5" />
                  Quick look
                </button>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.color}`}>
                  {badge.label}
                </span>
                <form action={updateDocumentScanStatus} className="flex items-center gap-1">
                  <input type="hidden" name="documentId" value={doc.id} />
                  <input type="hidden" name="clientId" value={clientId} />
                  <label className="sr-only" htmlFor={`scan-${doc.id}`}>
                    Scan status
                  </label>
                  <AutoSubmitSelect
                    id={`scan-${doc.id}`}
                    name="scanStatus"
                    defaultValue={doc.scan_status}
                    className="rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium"
                  >
                    <option value="pending">Processing</option>
                    <option value="clean">Received</option>
                    <option value="flagged">Review needed</option>
                  </AutoSubmitSelect>
                </form>
                <form action={assignDocumentToReturn} className="flex flex-wrap items-center gap-1">
                  <input type="hidden" name="documentId" value={doc.id} />
                  <input type="hidden" name="clientId" value={clientId} />
                  <select
                    name="taxReturnId"
                    defaultValue={doc.tax_return_id ?? ""}
                    className="max-w-[200px] rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium"
                    aria-label="Link to return"
                  >
                    <option value="">Unassigned</option>
                    {returns.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.tax_year} · {serviceLabels[r.service_type] ?? r.service_type}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-foreground hover:border-gold"
                  >
                    Link
                  </button>
                </form>
                <DocumentDownloadButton documentId={doc.id} clientId={clientId} fileName={doc.file_name} />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
