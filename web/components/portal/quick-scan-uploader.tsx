"use client"

import { useRef, useState } from "react"
import { Camera, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { recordUpload } from "@/app/(portal)/portal/upload/actions"
import { DEFAULT_DOCUMENT_PURPOSE, type DocumentPurpose } from "@/lib/document-purpose"
import { DocumentPurposeSelect } from "@/components/portal/document-purpose-select"

const ACCEPT = "image/jpeg,image/png,image/heic,application/pdf"
const MAX_SIZE = 25 * 1024 * 1024

async function sha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const hash = await crypto.subtle.digest("SHA-256", buf)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

export function QuickScanUploader({ userId }: { userId: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">("idle")
  const [message, setMessage] = useState("")
  const [documentPurpose, setDocumentPurpose] = useState<DocumentPurpose>(DEFAULT_DOCUMENT_PURPOSE)

  async function onPick(file: File | null) {
    if (!file) return
    if (file.size > MAX_SIZE) {
      setStatus("error")
      setMessage("File exceeds 25 MB limit.")
      return
    }

    setStatus("uploading")
    setMessage("")
    const supabase = createClient()
    const ext = file.name.split(".").pop() ?? "jpg"
    const uniqueName = `${Date.now()}-scan-${Math.random().toString(36).slice(2)}.${ext}`
    const filePath = `${userId}/${uniqueName}`

    const { error: storageError } = await supabase.storage.from("client-documents").upload(filePath, file, {
      upsert: false,
    })
    if (storageError) {
      setStatus("error")
      setMessage(storageError.message)
      return
    }

    const fileHash = await sha256Hex(file)
    const result = await recordUpload({
      fileName: file.name,
      filePath,
      fileSize: file.size,
      mimeType: file.type || "application/octet-stream",
      fileHash,
      documentPurpose,
    })
    if (result && "error" in result && result.error) {
      setStatus("error")
      setMessage(result.error)
      return
    }

    setStatus("done")
    const dup =
      result && "duplicateWarning" in result && result.duplicateWarning
        ? ` ${result.duplicateWarning}`
        : ""
    setMessage(`Scan uploaded securely.${dup}`)
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div className="rounded-xl border border-gold/35 bg-gold-pale/30 p-4">
      <p className="text-sm font-semibold text-navy">Quick scan from phone camera</p>
      <p className="mt-1 text-xs text-navy/75">
        Use this for ID and tax forms. Upload scanned images here instead of typing sensitive numbers in notes.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        capture="environment"
        className="hidden"
        onChange={(e) => void onPick(e.target.files?.[0] ?? null)}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-navy/80">Category</span>
        <DocumentPurposeSelect value={documentPurpose} onChange={setDocumentPurpose} />
      </div>
      <button
        type="button"
        disabled={status === "uploading"}
        onClick={() => inputRef.current?.click()}
        className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark disabled:opacity-60"
      >
        {status === "uploading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        {status === "uploading" ? "Uploading..." : "Scan with camera"}
      </button>
      {message ? (
        <p className={`mt-2 text-xs ${status === "done" ? "text-emerald-700" : "text-rose-700"}`}>{message}</p>
      ) : null}
    </div>
  )
}
