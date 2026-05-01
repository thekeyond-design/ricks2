import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getStaffAccessRole } from "@/lib/staff-access"
import { getStaffAdminBasePath } from "@/lib/staff-console-path"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get("q") ?? "").trim().toLowerCase()
  if (q.length < 2) {
    return NextResponse.json({ clients: [], documents: [] })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const access = await getStaffAccessRole(supabase, user)
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const adminBase = getStaffAdminBasePath()

  const { data: clientRows } = await supabase
    .from("clients")
    .select("id, entity_name, entity_type, profile_id")
    .limit(80)

  const rows = (clientRows ?? []) as {
    id: string
    entity_name: string | null
    entity_type: string | null
    profile_id: string
  }[]

  const profileIds = [...new Set(rows.map((r) => r.profile_id))]
  const { data: profiles } =
    profileIds.length > 0
      ? await supabase.from("profiles").select("id, full_name").in("id", profileIds)
      : { data: [] as { id: string; full_name: string | null }[] }

  const nameByProfile = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.full_name]))

  const clients = rows
    .filter((row) => {
      const name = (nameByProfile[row.profile_id] ?? "").toLowerCase()
      const ent = row.entity_name?.toLowerCase() ?? ""
      return name.includes(q) || ent.includes(q) || row.id.toLowerCase().includes(q)
    })
    .slice(0, 8)
    .map((row) => ({
      id: row.id,
      title: nameByProfile[row.profile_id] ?? row.entity_name ?? "Client",
      subtitle: [row.entity_name, row.entity_type].filter(Boolean).join(" · ") || "Folder",
      href: `${adminBase}/clients/${row.id}`,
    }))

  const { data: docRows } = await supabase
    .from("documents")
    .select("id, file_name, client_id, created_at")
    .ilike("file_name", `%${q}%`)
    .order("created_at", { ascending: false })
    .limit(12)

  const docList = (docRows ?? []) as {
    id: string
    file_name: string
    client_id: string
    created_at: string
  }[]

  const documents = docList.map((d) => ({
    id: d.id,
    title: d.file_name,
    subtitle: `Uploaded ${new Date(d.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
    href: `${adminBase}/clients/${d.client_id}`,
  }))

  return NextResponse.json({ clients, documents })
}
