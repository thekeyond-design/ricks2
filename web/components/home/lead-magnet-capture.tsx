"use client"

import { useState } from "react"

type FormState = "idle" | "submitting" | "success" | "error"

export function LeadMagnetCapture() {
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [website, setWebsite] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const [state, setState] = useState<FormState>("idle")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage(null)
    setDownloadUrl(null)
    setState("submitting")

    try {
      const res = await fetch("/api/lead-magnet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim() || undefined,
          email: email.trim(),
          magnet_key: "tax_checklist_2025",
          source: "homepage",
          website,
        }),
      })

      const body = (await res.json()) as { ok?: boolean; error?: string; downloadUrl?: string }
      if (!res.ok || !body.ok || !body.downloadUrl) {
        setState("error")
        setMessage(body.error ?? "Could not send the checklist. Please try again.")
        return
      }

      setState("success")
      setMessage("Sent. Your download is ready.")
      setDownloadUrl(body.downloadUrl)
      window.location.href = body.downloadUrl
    } catch {
      setState("error")
      setMessage("Network error. Please try again.")
    }
  }

  return (
    <section className="border-y border-border bg-muted/30 py-14 md:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid gap-8 rounded-2xl border border-border bg-white p-6 shadow-sm md:grid-cols-[1.1fr_1fr] md:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gold">Free download</p>
            <h2 className="mt-2 font-display text-3xl text-navy sm:text-4xl">
              Get the 2025 Tax Checklist
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-foreground/70">
              Enter your email and we&apos;ll unlock a practical checklist you can use before uploading anything.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-foreground/75">
              <li>- What to gather first</li>
              <li>- Common missing items that delay filing</li>
              <li>- Business and personal doc reminders</li>
            </ul>
          </div>

          <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-border bg-background p-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Name (optional)</span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
                placeholder="Jane Smith"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
                placeholder="you@example.com"
              />
            </label>

            <label className="hidden">
              Website
              <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
            </label>

            <button
              type="submit"
              disabled={state === "submitting"}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-gold px-4 text-sm font-semibold text-white hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-70"
            >
              {state === "submitting" ? "Sending..." : "Send me the checklist"}
            </button>

            {message ? (
              <p className={`text-xs ${state === "error" ? "text-destructive" : "text-emerald-700"}`}>{message}</p>
            ) : null}

            {downloadUrl ? (
              <a
                href={downloadUrl}
                className="inline-flex text-xs font-semibold text-navy underline underline-offset-2 hover:text-gold"
              >
                Download again
              </a>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  )
}

