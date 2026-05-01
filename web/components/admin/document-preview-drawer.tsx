"use client"

import { useEffect, useState, useTransition } from "react"
import { X, Download, Loader2, FileWarning } from "lucide-react"
import { signDocumentPreviewUrl } from "@/app/(admin)/console/[staffSegment]/admin/clients/[clientId]/document-actions"
import { DocumentDownloadButton } from "@/components/admin/document-download-button"
import { cn } from "@/lib/utils"

export function DocumentPreviewDrawer({
  open,
  onOpenChange,
  documentId,
  clientId,
  fileName,
  mimeType,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: string | null
  clientId: string
  fileName: string | null
  mimeType: string | null
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (!open || !documentId) {
      setUrl(null)
      setErr(null)
      return
    }
    setErr(null)
    startTransition(async () => {
      const res = await signDocumentPreviewUrl(documentId, clientId)
      if ("error" in res) {
        setErr(typeof res.error === "string" ? res.error : "Preview failed")
        setUrl(null)
        return
      }
      setUrl(res.signedUrl)
    })
  }, [open, documentId, clientId])

  if (!open || !documentId || !fileName) return null

  const isPdf = (mimeType ?? "").includes("pdf") || fileName.toLowerCase().endsWith(".pdf")
  const isImage = /^(image\/)/i.test(mimeType ?? "")

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-[150] bg-slate-950/25 backdrop-blur-[2px] transition-opacity"
        aria-label="Close preview"
        onClick={() => onOpenChange(false)}
      />
      <aside
        className={cn(
          "fixed right-0 top-0 z-[160] flex h-full w-full max-w-xl flex-col border-l border-slate-200/80",
          "bg-white shadow-2xl animate-in slide-in-from-right duration-300"
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">Quick look</p>
            <p className="truncate text-xs text-slate-500">{fileName}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <DocumentDownloadButton documentId={documentId} clientId={clientId} fileName={fileName} variant="icon" />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 bg-slate-100/80">
          {pending ? (
            <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading preview…
            </div>
          ) : err ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
              <FileWarning className="h-8 w-8 text-amber-600" />
              <p className="text-sm text-slate-700">{err}</p>
              <DocumentDownloadButton documentId={documentId} clientId={clientId} fileName={fileName} />
            </div>
          ) : url && isPdf ? (
            <iframe title={fileName} src={url} className="h-[calc(100vh-56px)] w-full border-0 bg-white" />
          ) : url && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="max-h-[calc(100vh-56px)] w-full object-contain" />
          ) : url ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16">
              <p className="text-sm text-slate-600">Inline preview isn&apos;t available for this file type.</p>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                Open in new tab
              </a>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  )
}
