import { NextResponse } from "next/server"
import { z } from "zod"
import { createAdminClient } from "@/lib/supabase/admin"
import { clientIpFromRequest } from "@/lib/intake-snapshot-rate-limit"
import { leadMagnetRateLimitOk } from "@/lib/lead-magnet-rate-limit"

const bodySchema = z.object({
  email: z.string().trim().email().max(320),
  full_name: z.string().trim().max(120).optional(),
  goals: z.string().trim().min(12).max(8000),
  website: z.literal("").optional(),
})

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req)
  if (!leadMagnetRateLimitOk(ip)) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 })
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

  try {
    const admin = createAdminClient()
    const { error } = await admin.from("precall_submissions").insert({
      email: parsed.data.email.toLowerCase(),
      full_name: parsed.data.full_name?.trim() || null,
      goals: parsed.data.goals,
      source: "consultation_prep",
    } as never)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (e) {
    const message = e instanceof Error ? e.message : "Server error"
    if (message.includes("Missing Supabase admin")) {
      return NextResponse.json({ error: "Form submission is not configured." }, { status: 503 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
