import { NextResponse } from "next/server"
import { z } from "zod"
import { createAdminClient } from "@/lib/supabase/admin"
import { DISCOVERY_KEYS } from "@/lib/discovery-rundown"
import { clientIpFromRequest, intakeSnapshotRateLimitOk } from "@/lib/intake-snapshot-rate-limit"

const bodySchema = z.object({
  situation_keys: z.array(z.string()).min(1).max(12),
  staff_summary: z.string().min(24).max(12000),
  /** Honeypot: must be absent or empty (bots often fill "website"). */
  website: z.literal("").optional(),
})

const allowed = new Set<string>(DISCOVERY_KEYS as unknown as readonly string[])

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req)
  if (!intakeSnapshotRateLimitOk(ip)) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 })
  }

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = bodySchema
    .strict()
    .safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 })
  }

  const { situation_keys, staff_summary } = parsed.data
  if (!situation_keys.every((k) => allowed.has(k))) {
    return NextResponse.json({ error: "Invalid situation key" }, { status: 400 })
  }

  try {
    const admin = createAdminClient()
    const { data, error } = await admin
      .from("intake_snapshots")
      .insert({
        situation_keys,
        staff_summary,
        source: "discovery_web",
      } as never)
      .select("id, link_token")
      .single()

    if (error || !data) {
      const msg = error?.message ?? "Insert failed"
      const missingTable =
        /intake_snapshots/i.test(msg) &&
        /schema cache|does not exist|Could not find the table|relation/i.test(msg)
      if (missingTable) {
        return NextResponse.json(
          {
            error:
              "Database table intake_snapshots is missing. In Supabase → SQL Editor, run the migration from web/supabase/migrations/005_intake_snapshots.sql (or your full migration chain), then retry.",
          },
          { status: 503 }
        )
      }
      return NextResponse.json({ error: msg }, { status: 500 })
    }

    const row = data as { id: string; link_token: string }
    return NextResponse.json({ id: row.id, linkToken: row.link_token })
  } catch (e) {
    const message = e instanceof Error ? e.message : "Server error"
    if (message.includes("Missing Supabase admin")) {
      return NextResponse.json({ error: "Intake persistence is not configured on this deployment." }, { status: 503 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
