"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Bot, MessageSquare, X } from "lucide-react"

const quickReplies: { q: string; a: string; href: string; cta: string }[] = [
  {
    q: "How do I upload my tax documents?",
    a: "Use the secure client portal so your files stay encrypted and tied to your return.",
    href: "/login",
    cta: "Open client portal",
  },
  {
    q: "Do you help with IRS letters?",
    a: "Yes. We handle IRS correspondence and can guide response steps based on your notice.",
    href: "/audit-advisory",
    cta: "View audit support",
  },
  {
    q: "Can I book a strategy call?",
    a: "Yes. You can schedule a consultation for tax, bookkeeping, and planning questions.",
    href: "/contact?focus=schedule",
    cta: "Book now",
  },
]

export function HomeChatWidget() {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(0)
  const current = useMemo(() => quickReplies[selected] ?? quickReplies[0], [selected])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-20 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full border border-navy/20 bg-white px-4 text-sm font-semibold text-navy shadow-lg transition hover:border-gold hover:text-gold sm:bottom-5"
        aria-expanded={open}
        aria-label={open ? "Close quick help chat" : "Open quick help chat"}
      >
        <MessageSquare className="h-4 w-4" />
        Quick Help
      </button>

      {open ? (
        <section className="fixed bottom-36 right-4 z-50 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-navy/15 bg-white shadow-2xl sm:bottom-20">
          <header className="flex items-center justify-between bg-navy px-4 py-3 text-white">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Bot className="h-4 w-4" />
              Rick Help Assistant
            </p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded p-1 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="space-y-3 p-4">
            <p className="text-xs text-muted-foreground">Fast answers for common questions.</p>
            <div className="space-y-2">
              {quickReplies.map((item, idx) => (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => setSelected(idx)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition ${
                    idx === selected
                      ? "border-navy/30 bg-navy/5 text-navy"
                      : "border-border bg-white text-foreground/75 hover:border-gold/40 hover:text-foreground"
                  }`}
                >
                  {item.q}
                </button>
              ))}
            </div>
            <div className="rounded-lg border bg-muted/20 p-3">
              <p className="text-sm font-medium text-foreground">{current.q}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{current.a}</p>
              <Link href={current.href} className="mt-2 inline-flex text-xs font-semibold text-gold hover:underline">
                {current.cta} →
              </Link>
            </div>
          </div>
        </section>
      ) : null}
    </>
  )
}
