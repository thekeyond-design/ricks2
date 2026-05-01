import { NextResponse } from "next/server"
import { z } from "zod"
import { createAdminClient } from "@/lib/supabase/admin"
import { clientIpFromRequest } from "@/lib/intake-snapshot-rate-limit"
import { leadMagnetRateLimitOk } from "@/lib/lead-magnet-rate-limit"
import { enqueueLeadNurtureSequence } from "@/lib/scheduled-email-queue"

const bodySchema = z.object({
  email: z.string().trim().email().max(320),
  full_name: z.string().trim().min(2).max(120).optional(),
  magnet_key: z.literal("tax_checklist_2025"),
  source: z.string().trim().min(1).max(60).optional(),
  website: z.literal("").optional(),
})

const DOWNLOADS: Record<"tax_checklist_2025", string> = {
  tax_checklist_2025: "/downloads/new-client-checklist.txt",
}

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req)
  if (!leadMagnetRateLimitOk(ip)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
  }

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = bodySchema.strict().safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 })
  }

  const { email, full_name, magnet_key, source } = parsed.data

  try {
    const admin = createAdminClient()
    const { data: row, error } = await admin
      .from("lead_magnet_captures")
      .insert({
        email: email.toLowerCase(),
        full_name: full_name ?? null,
        magnet_key,
        source: source ?? "homepage",
        consent: true,
        ip_address: ip,
        user_agent: req.headers.get("user-agent")?.slice(0, 500) ?? null,
      } as never)
      .select("id, created_at")
      .single()

    if (error || !row) {
      return NextResponse.json({ error: error?.message ?? "Insert failed" }, { status: 500 })
    }

    const cap = row as { id: string; created_at: string }
    try {
      await enqueueLeadNurtureSequence(admin, {
        captureId: cap.id,
        email: email.toLowerCase(),
        fullName: full_name ?? null,
        createdAt: cap.created_at,
      })
    } catch {
      /* nurture is best-effort; capture row is already stored */
    }

    return NextResponse.json({ ok: true, downloadUrl: DOWNLOADS[magnet_key] })
  } catch (e) {
    const message = e instanceof Error ? e.message : "Server error"
    if (message.includes("Missing Supabase admin")) {
      return NextResponse.json({ error: "Lead capture is not configured on this deployment." }, { status: 503 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

