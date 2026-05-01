"use client"

import { useState, useTransition } from "react"
import { Download, Loader2 } from "lucide-react"
import { signDocumentDownload } from "@/app/(admin)/console/[staffSegment]/admin/clients/[clientId]/document-actions"

export function DocumentDownloadButton({
  documentId,
  clientId,
  fileName,
  variant = "default",
}: {
  documentId: string
  clientId: string
  fileName: string
  variant?: "default" | "icon"
}) {
  const [err, setErr] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function onClick() {
    setErr(null)
    start(async () => {
      const res = await signDocumentDownload(documentId, clientId)
      if ("error" in res) {
        setErr(typeof res.error === "string" ? res.error : "Download failed")
        return
      }
      const a = document.createElement("a")
      a.href = res.signedUrl
      a.target = "_blank"
      a.rel = "noopener noreferrer"
      a.download = res.fileName || fileName
      a.click()
    })
  }

  if (variant === "icon") {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={onClick}
          disabled={pending}
          title="Download"
          className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
          <span className="sr-only">Download {fileName}</span>
        </button>
        {err ? <span className="text-[10px] text-red-600 max-w-[120px] text-right">{err}</span> : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-semibold text-foreground hover:border-gold hover:text-gold disabled:opacity-50"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
        Download
      </button>
      {err ? <span className="text-[10px] text-red-600 max-w-[140px] text-right">{err}</span> : null}
    </div>
  )
}
