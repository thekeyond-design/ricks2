import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(
  request: Request,
  context: { params: Promise<{ documentId: string }> }
) {
  const { documentId } = await context.params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const { data: clientRow } = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle()

  const clientId = (clientRow as { id: string } | null)?.id
  if (!clientId) {
    return NextResponse.redirect(new URL("/portal/dashboard", request.url))
  }

  const { data: document } = await supabase
    .from("documents")
    .select("id, file_path")
    .eq("id", documentId)
    .eq("client_id", clientId)
    .maybeSingle()

  const row = document as { id: string; file_path: string } | null
  if (!row) {
    return NextResponse.redirect(new URL("/portal/status", request.url))
  }

  const { data: signed } = await supabase.storage.from("client-documents").createSignedUrl(row.file_path, 120)
  const signedUrl = signed?.signedUrl
  if (!signedUrl) {
    return NextResponse.redirect(new URL("/portal/status", request.url))
  }

  void supabase.from("audit_log").insert({
    client_id: clientId,
    actor_id: user.id,
    action: "view",
    resource_type: "document",
    resource_id: row.id,
    metadata: { file_path: row.file_path },
  } as never)

  return NextResponse.redirect(signedUrl)
}
