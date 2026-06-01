"use client"

import { useState, useTransition } from "react"
import { Loader2, Send } from "lucide-react"
import { submitExistingClientAccessRequest } from "@/app/(marketing)/existing-customer/actions"

export function ExistingCustomerRequestForm() {
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null)
  const [pending, startTransition] = useTransition()

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage(null)
    const form = e.currentTarget
    const fd = new FormData(form)
    startTransition(async () => {
      const res = await submitExistingClientAccessRequest(fd)
      if (res.ok) {
        form.reset()
        setMessage({
          type: "ok",
          text: "Request received. Our office will review your email and send a secure signup link if you're in our client files.",
        })
      } else {
        setMessage({ type: "err", text: res.error })
      }
    })
  }

  return (
    <div id="request" className="scroll-mt-24">
      <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-border bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-navy">Request portal access</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Existing clients only. Enter the email we have on file — we&apos;ll verify and send a one-time signup link
            after approval.
          </p>
        </div>

        {message ? (
          <p
            role={message.type === "err" ? "alert" : "status"}
            className={`rounded-lg px-3 py-2 text-sm ${
              message.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-950"
                : "border border-rose-200 bg-rose-50 text-rose-950"
            }`}
          >
            {message.text}
          </p>
        ) : null}

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-foreground">Email on file with our office</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            className="w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold/40"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-foreground">Full name (optional)</span>
          <input
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Jane Smith"
            className="w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold/40"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-foreground">Note for the office (optional)</span>
          <textarea
            name="clientNote"
            rows={2}
            placeholder="Tax year, spouse name, or how we know you"
            className="w-full resize-none rounded-lg border border-input bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold/40"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-dark disabled:opacity-60"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" /> Submit access request
            </>
          )}
        </button>
      </form>
    </div>
  )
}
