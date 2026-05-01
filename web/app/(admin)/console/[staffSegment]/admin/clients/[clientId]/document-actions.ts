"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"

type ScanStatus = "pending" | "clean" | "flagged"

export async function updateDocumentScanStatus(formData: FormData) {
  const documentId = (formData.get("documentId") as string | null)?.trim() ?? ""
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const scanStatus = (formData.get("scanStatus") as string | null)?.trim() ?? ""

  if (!documentId || !clientId) return
  if (scanStatus !== "pending" && scanStatus !== "clean" && scanStatus !== "flagged") return

  const supabase = await createClient()
  const { error } = await supabase
    .from("documents")
    .update({ scan_status: scanStatus as ScanStatus } as never)
    .eq("id", documentId)
    .eq("client_id", clientId)

  if (error) return
  const adminBase = getStaffAdminBasePath()
  revalidatePath(`${adminBase}/clients/${clientId}`)
  revalidatePath(`${adminBase}/documents`)
}

export async function assignDocumentToReturn(formData: FormData) {
  const documentId = (formData.get("documentId") as string | null)?.trim() ?? ""
  const clientId = (formData.get("clientId") as string | null)?.trim() ?? ""
  const taxReturnIdRaw = (formData.get("taxReturnId") as string | null)?.trim() ?? ""
  const taxReturnId = taxReturnIdRaw.length > 0 ? taxReturnIdRaw : null

  if (!documentId || !clientId) return

  const supabase = await createClient()

  if (taxReturnId) {
    const { data: tr } = await supabase
      .from("tax_returns")
      .select("id")
      .eq("id", taxReturnId)
      .eq("client_id", clientId)
      .maybeSingle()
    if (!tr) return
  }

  const { error } = await supabase
    .from("documents")
    .update({ tax_return_id: taxReturnId } as never)
    .eq("id", documentId)
    .eq("client_id", clientId)

  if (error) return
  const adminBase = getStaffAdminBasePath()
  revalidatePath(`${adminBase}/clients/${clientId}`)
  revalidatePath(`${adminBase}/documents`)
}

export async function signDocumentDownload(documentId: string, clientId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Unauthorized" as const }

  const { data: doc, error: fetchErr } = await supabase
    .from("documents")
    .select("id, client_id, file_path, file_name")
    .eq("id", documentId)
    .eq("client_id", clientId)
    .maybeSingle()

  if (fetchErr || !doc) return { error: "Not found" as const }

  const row = doc as { id: string; client_id: string; file_path: string; file_name: string }

  const { data: signed, error: signErr } = await supabase.storage
    .from("client-documents")
    .createSignedUrl(row.file_path, 120)

  if (signErr || !signed?.signedUrl) return { error: signErr?.message ?? "Sign failed" }

  void supabase.from("audit_log").insert({
    client_id: clientId,
    actor_id: user.id,
    action: "download",
    resource_type: "document",
    resource_id: documentId,
    metadata: { file_name: row.file_name, file_path: row.file_path },
  } as never)

  return { signedUrl: signed.signedUrl, fileName: row.file_name }
}

/** Short-lived signed URL for in-app preview (iframe). Audited separately from download. */
export async function signDocumentPreviewUrl(documentId: string, clientId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Unauthorized" as const }

  const { data: doc, error: fetchErr } = await supabase
    .from("documents")
    .select("id, client_id, file_path, file_name, mime_type")
    .eq("id", documentId)
    .eq("client_id", clientId)
    .maybeSingle()

  if (fetchErr || !doc) return { error: "Not found" as const }

  const row = doc as {
    id: string
    client_id: string
    file_path: string
    file_name: string
    mime_type: string | null
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from("client-documents")
    .createSignedUrl(row.file_path, 300)

  if (signErr || !signed?.signedUrl) return { error: signErr?.message ?? "Sign failed" }

  void supabase.from("audit_log").insert({
    client_id: clientId,
    actor_id: user.id,
    action: "view",
    resource_type: "document",
    resource_id: documentId,
    metadata: { file_name: row.file_name, file_path: row.file_path },
  } as never)

  return {
    signedUrl: signed.signedUrl,
    fileName: row.file_name,
    mimeType: row.mime_type ?? "application/octet-stream",
  }
}
