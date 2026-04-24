"use server"

import { createClient } from "@/lib/supabase/server"

export async function recordUpload(payload: {
  clientId:  string
  fileName:  string
  filePath:  string
  fileSize:  number
  mimeType:  string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { error } = await supabase.from("documents").insert({
    client_id:   payload.clientId,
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
