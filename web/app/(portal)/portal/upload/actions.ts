"use server"

import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"

export async function recordUpload(payload: {
  fileName:  string
  filePath:  string
  fileSize:  number
  mimeType:  string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) return { error: "Could not resolve client record" }

  const windowStart = new Date(Date.now() - 60_000).toISOString()
  const { count } = await supabase
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("uploaded_by", user.id)
    .gte("created_at", windowStart)
  if ((count ?? 0) >= 20) {
    return { error: "Upload limit reached. Please wait a minute and try again." }
  }

  const { error } = await supabase.from("documents").insert({
    client_id:   clientId,
    file_name:   payload.fileName,
    file_path:   payload.filePath,
    file_size:   payload.fileSize,
    mime_type:   payload.mimeType,
    uploaded_by: user.id,
    scan_status: "pending",
  } as never)

  if (error) return { error: error.message }
  return { success: true }
}
