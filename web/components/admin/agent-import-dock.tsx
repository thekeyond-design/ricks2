"use client"

import { useRef, useState, useTransition } from "react"
import { Upload, FileText, Download, CheckCircle, AlertCircle, Loader2 } from "lucide-react"
import { createImportBatch } from "@/app/(admin)/console/[staffSegment]/admin/clients/[clientId]/import-actions"
import type { AgentKind } from "@/types/database"

interface ImportBatchResult {
  batchId?: string
  rowCount?: number
  error?: string
}

interface ExportArtifactRow {
  id: string
  agent_kind: AgentKind
  format: string
  file_name: string
  content_hash: string
  created_at: string
}

interface AgentImportDockProps {
  clientId: string
  taxReturnId?: string | null
  staffSegment: string
  recentArtifacts?: ExportArtifactRow[]
}

export function AgentImportDock({
  clientId,
  taxReturnId,
  recentArtifacts = [],
}: AgentImportDockProps) {
  const [agentKind, setAgentKind] = useState<AgentKind>("bookkeeping")
  const [label, setLabel] = useState("")
  const [csvText, setCsvText] = useState("")
  const [result, setResult] = useState<ImportBatchResult | null>(null)
  const [isPending, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setCsvText((ev.target?.result as string) ?? "")
      if (!label) setLabel(file.name)
    }
    reader.readAsText(file)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setCsvText((ev.target?.result as string) ?? "")
      if (!label) setLabel(file.name)
    }
    reader.readAsText(file)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setResult(null)
    const fd = new FormData()
    fd.set("clientId", clientId)
    fd.set("agentKind", agentKind)
    fd.set("taxReturnId", taxReturnId ?? "")
    fd.set("label", label)
    fd.set("rawCsv", csvText)
    startTransition(async () => {
      const res = await createImportBatch(fd)
      setResult(res ?? { error: "No response" })
    })
  }

  return (
    <div className="rounded-xl border bg-white shadow-sm divide-y">
      {/* Import section */}
      <div className="px-5 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Upload className="w-4 h-4 text-muted-foreground" />
            Import Transactions / Data
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAgentKind("bookkeeping")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                agentKind === "bookkeeping"
                  ? "bg-navy text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              Bookkeeping
            </button>
            <button
              type="button"
              onClick={() => setAgentKind("tax")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                agentKind === "tax"
                  ? "bg-navy text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              Tax
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-border rounded-lg px-4 py-6 text-center cursor-pointer hover:border-gold transition-colors"
          >
            <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">
              Drop a CSV file here, or{" "}
              <span className="text-navy font-semibold underline">browse</span>
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Accepts any bank/QBO/accounting export (CSV)
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {csvText && (
            <p className="text-xs text-green-700 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" />
              {csvText.split("\n").length - 1} rows loaded
            </p>
          )}

          <input
            type="text"
            placeholder="Label (optional — e.g. Jan 2025 Bank Statement)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending || !csvText.trim()}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isPending ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-4 h-4 animate-spin" /> Importing…
                </span>
              ) : (
                "Import Batch"
              )}
            </button>
          </div>
        </form>

        {result && (
          <div className={`rounded-lg px-3 py-2 text-sm flex items-start gap-2 ${
            result.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
          }`}>
            {result.error ? (
              <><AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />{result.error}</>
            ) : (
              <><CheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
                Batch imported: {result.rowCount} rows — batch ID{" "}
                <code className="font-mono text-xs">{result.batchId?.slice(0, 8)}…</code>
                . Now queue an agent run and paste this batch ID to process.
              </>
            )}
          </div>
        )}
      </div>

      {/* Export artifacts section */}
      {recentArtifacts.length > 0 && (
        <div className="px-5 py-4 space-y-2">
          <p className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Download className="w-4 h-4 text-muted-foreground" />
            Export Artifacts
          </p>
          <div className="space-y-1">
            {recentArtifacts.map((artifact) => (
              <div key={artifact.id} className="flex items-center justify-between gap-3 py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="text-xs truncate text-foreground">{artifact.file_name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {artifact.agent_kind} · {artifact.format}
                  </span>
                </div>
                <a
                  href={`/api/export-artifact/${artifact.id}`}
                  download={artifact.file_name}
                  className="text-xs font-semibold text-navy hover:underline shrink-0"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
