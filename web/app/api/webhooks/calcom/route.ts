import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { cancelBookingEmailsForCalUid, enqueueBookingFollowUp } from "@/lib/scheduled-email-queue"

export const dynamic = "force-dynamic"

type CalWebhookBody = {
  triggerEvent?: string
  payload?: Record<string, unknown>
}

function firstString(...vals: unknown[]) {
  for (const v of vals) {
    if (typeof v === "string" && v.trim()) return v.trim()
  }
  return ""
}

function parseCalBooking(body: CalWebhookBody) {
  const root = (body.payload ?? body) as Record<string, unknown>
  const uid = firstString(root.uid, root.bookingId, root.id)
  const startIso = firstString(root.startTime, root.start, root.startTime as string)
  const attendees = (Array.isArray(root.attendees) ? root.attendees : []) as Record<string, unknown>[]
  const first = attendees[0] ?? {}
  const email = firstString(first.email)
  const name = firstString(first.name)
  return { uid, startIso, email, name }
}

function formatStartLabel(iso: string) {
  try {
    const d = new Date(iso)
    return d.toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    })
  } catch {
    return iso
  }
}

export async function POST(req: Request) {
  const secret = process.env.CALCOM_WEBHOOK_SECRET?.trim()
  if (!secret) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
      return NextResponse.json({ error: "CALCOM_WEBHOOK_SECRET is not configured" }, { status: 503 })
    }
    return NextResponse.json({
      ok: true,
      skipped: "CALCOM_WEBHOOK_SECRET not set — booking emails disabled until you add a secret and configure the Cal.com webhook.",
    })
  }

  const auth = req.headers.get("authorization")
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let json: CalWebhookBody
  try {
    json = (await req.json()) as CalWebhookBody
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const trigger = (json.triggerEvent ?? "").toUpperCase()
  const { uid, startIso, email, name } = parseCalBooking(json)

  if (!uid) {
    return NextResponse.json({ ok: true, skipped: "no uid" })
  }

  try {
    const admin = createAdminClient()

    if (trigger.includes("CANCEL")) {
      await cancelBookingEmailsForCalUid(admin, uid)
      return NextResponse.json({ ok: true, cancelled: uid })
    }

    if (!email || !startIso) {
      return NextResponse.json({ ok: true, skipped: "missing email or start" })
    }

    const isCreated = trigger.includes("CREATED") && !trigger.includes("CANCEL")
    const isReschedule = trigger.includes("RESCHEDULE")
    if (isCreated || isReschedule) {
      if (isReschedule) {
        await cancelBookingEmailsForCalUid(admin, uid)
      }
      await enqueueBookingFollowUp(admin, {
        to_email: email,
        attendee_name: name || null,
        start_iso: startIso,
        start_label: formatStartLabel(startIso),
        cal_uid: uid,
      })
    }

    return NextResponse.json({ ok: true })
  } catch (e) {
    const message = e instanceof Error ? e.message : "Webhook error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
