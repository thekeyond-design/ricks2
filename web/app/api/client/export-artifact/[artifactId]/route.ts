import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/client/export-artifact/[artifactId]
 * Client download for artifacts linked to an approved agent run (RLS-enforced).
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
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: artifact, error } = await supabase
    .from("export_artifacts")
    .select("file_name, format, content")
    .eq("id", artifactId)
    .maybeSingle()

  if (error || !artifact) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const row = artifact as { file_name: string; format: string; content: string }
  const contentType =
    row.format === "csv"
      ? "text/csv"
      : row.format === "markdown"
        ? "text/markdown"
        : "text/plain"

  return new NextResponse(row.content, {
    headers: {
      "Content-Type": `${contentType}; charset=utf-8`,
      "Content-Disposition": `attachment; filename="${row.file_name}"`,
    },
  })
}
