import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/export-artifact/[artifactId]
 * Staff-only route to download an export artifact's text content as a file.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ artifactId: string }> }
) {
  const { artifactId } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Verify caller is staff/admin
  const { data: profileData } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  const profile = profileData as { role: string } | null
  if (!profile || !["staff", "admin"].includes(profile.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // Cast through unknown — export_artifacts table is new (post-migration)
  const sb = supabase as unknown as {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (col: string, val: string) => {
          maybeSingle: () => Promise<{ data: { file_name: string; format: string; content: string } | null; error: { message: string } | null }>
        }
      }
    }
  }

  const { data: artifact, error } = await sb
    .from("export_artifacts")
    .select("file_name, format, content")
    .eq("id", artifactId)
    .maybeSingle()

  if (error || !artifact) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const { file_name, format, content } = artifact

  const contentType = format === "csv"
    ? "text/csv"
    : format === "markdown"
    ? "text/markdown"
    : "text/plain"

  return new NextResponse(content, {
    headers: {
      "Content-Type": `${contentType}; charset=utf-8`,
      "Content-Disposition": `attachment; filename="${file_name}"`,
    },
  })
}
