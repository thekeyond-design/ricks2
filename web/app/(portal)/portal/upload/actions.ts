"use server"

import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { DEFAULT_DOCUMENT_PURPOSE, isDocumentPurpose } from "@/lib/document-purpose"
import { UPLOAD_CONSENT_TEXT, UPLOAD_CONSENT_VERSION } from "./consent-copy"

type SensitivityLevel =
  | "PUBLIC"
  | "INTERNAL"
  | "CONFIDENTIAL"
  | "TAX_RESTRICTED"
  | "TAX_IDENTITY"

function inferSensitivityLevel(fileName: string, mimeType: string): SensitivityLevel {
  const base = fileName.toLowerCase()
  if (
    /passport|driver|license|state[\s_-]?id|identification|photo[\s_-]?id/i.test(base)
  ) {
    return "TAX_IDENTITY"
  }
  if (
    /w-?2|1099|1098|k-?1|payroll|ssn|social|ein|w-?9|tax[\s_-]?return|irs|notice/i.test(base)
  ) {
    return "TAX_RESTRICTED"
  }
  if (mimeType.startsWith("image/") || mimeType === "application/pdf") {
    return "CONFIDENTIAL"
  }
  return "CONFIDENTIAL"
}

function isValidSha256Hex(hash: string | undefined): hash is string {
  if (!hash) return false
  return /^[a-f0-9]{64}$/i.test(hash)
}

export async function hasUploadConsentAccepted(): Promise<{ ok: boolean; accepted: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, accepted: false, error: "Not authenticated" }

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) return { ok: false, accepted: false, error: "Could not resolve client record" }

  const { data, error } = await supabase
    .from("consents" as never)
    .select("id")
    .eq("client_id", clientId)
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle()

  if (error && !error.message.includes("relation") && !error.message.includes("does not exist")) {
    return { ok: false, accepted: false, error: error.message }
  }

  return { ok: true, accepted: !!data }
}

export async function acceptUploadConsent(): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: "Not authenticated" }

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) return { ok: false, error: "Could not resolve client record" }

  const h = await headers()
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null
  const userAgent = h.get("user-agent") ?? null

  const { error } = await supabase.from("consents" as never).insert({
    client_id: clientId,
    user_id: user.id,
    consent_version: UPLOAD_CONSENT_VERSION,
    consent_text: UPLOAD_CONSENT_TEXT,
    ip_address: ip,
    user_agent: userAgent,
  } as never)

  if (error) {
    if (error.message.includes("relation") || error.message.includes("does not exist")) {
      return { ok: false, error: "Consent storage is not ready. Run database migration 005_security_layer." }
    }
    return { ok: false, error: error.message }
  }

  revalidatePath("/portal/upload")
  return { ok: true }
}

export async function recordUpload(payload: {
  fileName: string
  filePath: string
  fileSize: number
  mimeType: string
  documentPurpose?: string
  /** SHA-256 hex (64 chars), computed client-side */
  fileHash?: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) return { error: "Could not resolve client record" }

  const expectedPrefix = `${user.id}/`
  if (!payload.filePath.startsWith(expectedPrefix)) {
    return { error: "Invalid upload path" }
  }

  const windowStart = new Date(Date.now() - 60_000).toISOString()
  const { count } = await supabase
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("uploaded_by", user.id)
    .gte("created_at", windowStart)
  if ((count ?? 0) >= 20) {
    return { error: "Upload limit reached. Please wait a minute and try again." }
  }

  const sensitivity_level = inferSensitivityLevel(payload.fileName, payload.mimeType)
  const document_purpose = isDocumentPurpose(payload.documentPurpose ?? "")
    ? payload.documentPurpose
    : DEFAULT_DOCUMENT_PURPOSE

  let duplicateWarning: string | undefined
  const fileHash = isValidSha256Hex(payload.fileHash) ? payload.fileHash.toLowerCase() : null

  if (fileHash) {
    const { data: dup } = await supabase
      .from("documents")
      .select("id, file_name")
      .eq("client_id", clientId)
      .eq("file_hash", fileHash)
      .limit(1)
      .maybeSingle()

    if (dup) {
      const row = dup as { file_name: string }
      duplicateWarning = `This file matches a previous upload (${row.file_name}). Stored again for your records; confirm it is not a duplicate submission.`
    }
  }

  const baseRow = {
    client_id: clientId,
    file_name: payload.fileName,
    file_path: payload.filePath,
    file_size: payload.fileSize,
    mime_type: payload.mimeType,
    uploaded_by: user.id,
    scan_status: "pending" as const,
    document_purpose,
  }

  const { error } = await supabase.from("documents").insert({
    ...baseRow,
    file_hash: fileHash,
    sensitivity_level,
  } as never)

  if (error) {
    if (
      error.message.includes("file_hash") ||
      error.message.includes("sensitivity_level") ||
      error.message.includes("document_purpose")
    ) {
      const { error: e2 } = await supabase.from("documents").insert({
        ...baseRow,
      } as never)
      if (e2) return { error: e2.message }
      return { success: true as const, duplicateWarning }
    }
    return { error: error.message }
  }

  return { success: true as const, duplicateWarning }
}
