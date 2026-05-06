import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ensureClientRecord } from "@/lib/portal/ensure-client"
import { PortalAccountMissing } from "@/components/portal/portal-account-missing"
import { sendClientMessage } from "./actions"
import type { Message } from "@/types/database"
import { MessageSquare, ShieldCheck, BellRing } from "lucide-react"

export const metadata = { title: "Messages | Rick Accounting" }

export default async function PortalMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; error?: string; sent?: string }>
}) {
  const sp = await searchParams
  const preset = sp.preset === "return-copy"
    ? "Hi team — can you help me get a copy of my completed return? If there is a preparation or retrieval fee, please let me know before processing."
    : ""
  const sensitiveError = sp.error === "sensitive"
  const rateError = sp.error === "rate"
  const sentOk = sp.sent === "1"

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const clientId = await ensureClientRecord(user.id)
  if (!clientId) {
    return (
      <div className="py-12">
        <PortalAccountMissing />
      </div>
    )
  }

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() } as never)
    .eq("client_id", clientId)
    .eq("sender_role", "staff")
    .is("read_at", null)

  const { data } = await supabase
    .from("messages")
    .select("id, sender_role, body, created_at")
    .eq("client_id", clientId)
    .order("created_at", { ascending: true })

  const messages = (data ?? []) as Pick<Message, "id" | "sender_role" | "body" | "created_at">[]
  const staffCount = messages.filter((m) => m.sender_role === "staff").length

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-navy/10 bg-gradient-to-br from-navy to-navy-dark px-6 py-6 text-white shadow-lg">
        <h1 className="text-2xl font-bold">Secure Messages</h1>
        <p className="mt-1 text-sm text-white/80">
          Ask questions and receive updates from your preparer in one protected thread.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <p className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5" /> Private by default
          </p>
          <p className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
            <BellRing className="h-3.5 w-3.5" /> {staffCount} staff update{staffCount === 1 ? "" : "s"} in thread
          </p>
        </div>
      </section>

      <section className="rounded-2xl border bg-white shadow-sm">
        {sensitiveError ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            For your protection, please do not type SSNs in messages. Upload a scanned document instead.
          </div>
        ) : null}
        {rateError ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            You are sending messages too quickly. Please wait a minute and try again.
          </div>
        ) : null}
        {sentOk ? (
          <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            Message sent securely.
          </div>
        ) : null}
        {messages.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <MessageSquare className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">No messages yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Start the thread below and our team will reply here.
            </p>
          </div>
        ) : (
          <div className="max-h-[460px] overflow-y-auto px-4 py-4 space-y-3 bg-[radial-gradient(circle_at_top_right,_rgba(200,130,26,0.07),_transparent_45%)]">
            {messages.map((msg) => {
              const mine = msg.sender_role === "client"
              return (
                <div key={msg.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                      mine ? "bg-gold text-white" : "bg-muted text-foreground"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                    <p className={`mt-1 text-[11px] ${mine ? "text-white/80" : "text-muted-foreground"}`}>
                      {new Date(msg.created_at).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <form action={sendClientMessage} className="rounded-2xl border bg-white p-4 shadow-sm space-y-3">
        <label htmlFor="body" className="text-sm font-medium text-foreground">
          New message
        </label>
        <textarea
          id="body"
          name="body"
          required
          rows={4}
          maxLength={2000}
          defaultValue={preset}
          placeholder={preset ? undefined : "Type your question or update for our team..."}
          className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Do not include full SSNs or bank account numbers.</p>
          <button
            type="submit"
            className="h-11 rounded-lg bg-gold px-4 text-sm font-semibold text-white hover:bg-gold/90 transition-colors"
          >
            Send Secure Message
          </button>
        </div>
      </form>
    </div>
  )
}

