"use client"

import { useCallback, useState } from "react"
import { useDropzone } from "react-dropzone"
import { createClient } from "@/lib/supabase/client"
import { recordUpload } from "@/app/(portal)/portal/upload/actions"
import { Upload, FileText, CheckCircle, XCircle, Loader2, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { DEFAULT_DOCUMENT_PURPOSE, type DocumentPurpose } from "@/lib/document-purpose"
import { DocumentPurposeSelect } from "@/components/portal/document-purpose-select"

const ACCEPTED_TYPES = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/tiff": [".tif", ".tiff"],
  "image/heic": [".heic"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
}

const MAX_SIZE = 25 * 1024 * 1024 // 25 MB

async function sha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const hash = await crypto.subtle.digest("SHA-256", buf)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

type FileStatus = "pending" | "uploading" | "done" | "error"

interface FileItem {
  file: File
  status: FileStatus
  documentPurpose: DocumentPurpose
  error?: string
  warn?: string
  progress: number
}

export function UploadZone({ userId }: { userId: string }) {
  const [files, setFiles] = useState<FileItem[]>([])
  const [uploading, setUploading] = useState(false)

  const updateFile = (index: number, patch: Partial<FileItem>) =>
    setFiles((prev) => prev.map((f, i) => i === index ? { ...f, ...patch } : f))

  const onDrop = useCallback((accepted: File[]) => {
    const newItems: FileItem[] = accepted.map((file) => ({
      file,
      status: "pending",
      progress: 0,
      documentPurpose: DEFAULT_DOCUMENT_PURPOSE,
    }))
    setFiles((prev) => [...prev, ...newItems])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: MAX_SIZE,
    onDropRejected: (rejected) => {
      const newItems: FileItem[] = rejected.map(({ file, errors }) => ({
        file,
        status: "error",
        progress: 0,
        documentPurpose: DEFAULT_DOCUMENT_PURPOSE,
        error: errors[0]?.code === "file-too-large"
          ? "File exceeds 25 MB limit"
          : "File type not supported",
      }))
      setFiles((prev) => [...prev, ...newItems])
    },
  })

  async function uploadAll() {
    const pending = files.filter((f) => f.status === "pending")
    if (!pending.length) return
    setUploading(true)

    const supabase = createClient()

    for (let i = 0; i < files.length; i++) {
      const item = files[i]
      if (item.status !== "pending") continue

      updateFile(i, { status: "uploading", progress: 10 })

      const ext      = item.file.name.split(".").pop()
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const filePath = `${userId}/${uniqueName}`

      const { error: storageError } = await supabase.storage
        .from("client-documents")
        .upload(filePath, item.file, { upsert: false })

      if (storageError) {
        updateFile(i, { status: "error", error: storageError.message, progress: 0 })
        continue
      }

      updateFile(i, { progress: 70 })

      const fileHash = await sha256Hex(item.file)
      const result = await recordUpload({
        fileName: item.file.name,
        filePath,
        fileSize: item.file.size,
        mimeType: item.file.type,
        fileHash,
        documentPurpose: item.documentPurpose,
      })

      if (result && "error" in result && result.error) {
        updateFile(i, { status: "error", error: result.error, progress: 0 })
      } else {
        const dup =
          result && "duplicateWarning" in result ? result.duplicateWarning : undefined
        updateFile(i, {
          status: "done",
          progress: 100,
          ...(dup ? { warn: dup } : {}),
        })
      }
    }

    setUploading(false)
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const pendingCount = files.filter((f) => f.status === "pending").length
  const doneCount    = files.filter((f) => f.status === "done").length

  return (
    <div className="space-y-4">
      {/* dropzone */}
      <div
        {...getRootProps()}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center cursor-pointer transition-colors",
          isDragActive
            ? "border-gold bg-gold/5"
            : "border-border bg-muted/20 hover:border-gold/50 hover:bg-gold/5"
        )}
      >
        <input {...getInputProps()} />
        <Upload className={cn("w-8 h-8 mb-3 transition-colors", isDragActive ? "text-gold" : "text-muted-foreground/50")} />
        <p className="text-sm font-medium text-foreground">
          {isDragActive ? "Drop files here" : "Drag & drop files, or click to browse"}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          PDF, JPG, PNG, HEIC, Word, Excel · Max 25 MB per file
        </p>
      </div>

      {/* file list */}
      {files.length > 0 && (
        <div className="rounded-xl border bg-white shadow-sm divide-y">
          {files.map((item, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">{item.file.name}</p>
                {item.status === "pending" ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Category</span>
                    <DocumentPurposeSelect
                      value={item.documentPurpose}
                      onChange={(documentPurpose) => updateFile(i, { documentPurpose })}
                    />
                  </div>
                ) : null}
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-xs text-muted-foreground">
                    {(item.file.size / 1024 / 1024).toFixed(1)} MB
                  </p>
                  {item.status === "uploading" && (
                    <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden max-w-24">
                      <div
                        className="h-full bg-gold rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                  {item.error && (
                    <p className="text-xs text-destructive">{item.error}</p>
                  )}
                  {item.warn && (
                    <p className="text-xs text-amber-700">{item.warn}</p>
                  )}
                </div>
              </div>
              <div className="shrink-0">
                {item.status === "pending"   && <button onClick={() => removeFile(i)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>}
                {item.status === "uploading" && <Loader2 className="w-4 h-4 text-gold animate-spin" />}
                {item.status === "done"      && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                {item.status === "error"     && <XCircle className="w-4 h-4 text-destructive" />}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* actions */}
      {files.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {doneCount > 0 && `${doneCount} uploaded · `}
            {pendingCount > 0 && `${pendingCount} ready to upload`}
          </p>
          <div className="flex gap-2">
            {doneCount > 0 && pendingCount === 0 && !uploading && (
              <button
                onClick={() => setFiles([])}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear
              </button>
            )}
            {pendingCount > 0 && (
              <button
                onClick={uploadAll}
                disabled={uploading}
                className="flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-white hover:bg-gold/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {uploading ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading…</> : `Upload ${pendingCount} file${pendingCount > 1 ? "s" : ""}`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
