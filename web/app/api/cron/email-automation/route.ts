import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import {
  enforcePortalRetention,
  fetchDueScheduledEmails,
  processScheduledEmail,
  scanClientsWithoutUploads,
  scanStaleCheckoutQuotes,
} from "@/lib/scheduled-email-queue"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  const auth = req.headers.get("authorization")

  if (!secret) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
      return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 })
    }
    return NextResponse.json({
      ok: true,
      skipped:
        "CRON_SECRET is not set — add it in Vercel → Settings → Environment Variables, then redeploy. Vercel sends Authorization: Bearer <CRON_SECRET> on each cron invocation (see vercel.json; Hobby allows once per day).",
    })
  }

  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const admin = createAdminClient()
    await scanStaleCheckoutQuotes(admin)
    await scanClientsWithoutUploads(admin)
    await enforcePortalRetention(admin, 7)

    const due = await fetchDueScheduledEmails(admin, 30)
    let sent = 0
    let failed = 0
    for (const row of due) {
      try {
        await processScheduledEmail(admin, row)
        const { data: check } = await admin
          .from("scheduled_emails")
          .select("status")
          .eq("id", row.id)
          .single()
        const st = (check as { status?: string } | null)?.status
        if (st === "sent") sent += 1
        if (st === "failed") failed += 1
      } catch {
        failed += 1
      }
    }

    return NextResponse.json({ ok: true, processed: due.length, sent, failed })
  } catch (e) {
    const message = e instanceof Error ? e.message : "Cron error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
