import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

function isClientSafeMarkdown(fileName: string, format: string): boolean {
  if (format !== "markdown") return false
  const name = fileName.toLowerCase()
  if (name.includes("drake")) return false
  if (name.includes("prep-packet")) return false
  if (name.includes("prep_packet")) return false
  return true
}

/**
 * GET /api/client/export-artifact/[artifactId]
 * Client-safe download route for approved-run summary artifacts only.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ artifactId: string }> }
) {
  const { artifactId } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: clientRow } = await supabase
    .from("clients")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle()
  const clientId = (clientRow as { id: string } | null)?.id
  if (!clientId) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const admin = createAdminClient()
  const { data: artifactData } = await admin
    .from("export_artifacts")
    .select("id, client_id, agent_run_id, format, file_name, content")
    .eq("id", artifactId)
    .maybeSingle()

  const artifact = artifactData as {
    id: string
    client_id: string
    agent_run_id: string
    format: string
    file_name: string
    content: string
  } | null

  if (!artifact || artifact.client_id !== clientId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  if (!isClientSafeMarkdown(artifact.file_name, artifact.format)) {
    return NextResponse.json({ error: "Forbidden artifact type" }, { status: 403 })
  }

  const { data: runData } = await admin
    .from("agent_runs")
    .select("id, client_id, status, output_payload")
    .eq("id", artifact.agent_run_id)
    .maybeSingle()

  const run = runData as {
    id: string
    client_id: string
    status: string
    output_payload: Record<string, unknown> | null
  } | null
  if (!run || run.client_id !== clientId || run.status !== "approved") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const exportIds = Array.isArray(run.output_payload?.export_artifact_ids)
    ? (run.output_payload?.export_artifact_ids as string[])
    : []
  if (!exportIds.includes(artifact.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  void admin.from("audit_log").insert({
    client_id: clientId,
    actor_id: user.id,
    action: "download",
    resource_type: "export_artifact",
    resource_id: artifact.id,
    metadata: { file_name: artifact.file_name, via: "client_export_route" },
  } as never)

  return new NextResponse(artifact.content, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${artifact.file_name}"`,
    },
  })
}
