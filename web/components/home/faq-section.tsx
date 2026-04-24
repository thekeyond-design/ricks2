"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

const faqs = [
  {
    q: "Can I upload documents from my phone?",
    a: "Yes — our portal is built for mobile. Take a photo of your W-2, 1099, or any document and upload it directly from your phone's camera. We accept PDFs, JPGs, and PNGs. Every upload is confirmed with a receipt.",
  },
  {
    q: "Do you work with remote clients?",
    a: "Absolutely. A large portion of our clients handle everything remotely — account setup, document upload, organizer completion, review, e-sign, and filing — without setting foot in the office. We have phone and virtual appointment options for every service.",
  },
  {
    q: "What documents do I need to bring?",
    a: "At minimum: a photo ID, your Social Security number, last year's return, and all W-2s and 1099s. If you had business income, a rental, retirement distributions, investments, or Marketplace insurance, there are additional docs. Our organizer walks you through exactly what applies to you.",
  },
  {
    q: "Can you help if I haven't filed in a few years?",
    a: "Yes. Prior-year returns are something we handle regularly. We'll figure out what's owed, what penalties may apply, and the best path forward — whether that's filing as-is, an installment agreement, or another resolution. Get in touch and we'll walk through it.",
  },
  {
    q: "Do you help with QuickBooks?",
    a: "Yes — setup, cleanup, catch-up, and ongoing support. If your books are a mess or you've never used QuickBooks before, we'll get them organized. Our bookkeeping service integrates directly with QuickBooks for monthly reconciliation and reporting.",
  },
  {
    q: "What if I get a letter from the IRS?",
    a: "Don't ignore it and don't panic. Most IRS letters are routine — a mismatch, a clarification request, or a notice about a payment. Bring the letter to us (or upload it to the portal) and we'll tell you exactly what it means and what to do next.",
  },
  {
    q: "How do I know where my return stands?",
    a: "Your client portal shows a live status for your return: Documents Received → In Review → Missing Items (if any) → Ready to Sign → Filed. You'll also get notifications when something needs your attention — no need to call to check in.",
  },
  {
    q: "Is my information secure?",
    a: "Yes. All documents are encrypted in transit and at rest. Nothing sensitive ever goes through regular email. Our portal uses encrypted upload, role-based access, and a full audit trail of every upload, view, and signature. We follow IRS Publication 4557 security standards.",
  },
]

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-semibold text-navy hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 rounded-sm"
      >
        {q}
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-gold transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      <div
        className={cn(
          "overflow-hidden transition-all duration-200",
          open ? "max-h-96 pb-5" : "max-h-0"
        )}
      >
        <p className="text-sm text-foreground/65 leading-relaxed">{a}</p>
      </div>
    </div>
  )
}

export function FaqSection() {
  return (
    <section className="py-20 bg-secondary/40">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid gap-14 lg:grid-cols-[360px_1fr] items-start">
          {/* Left */}
          <div className="lg:sticky lg:top-24">
            <p className="text-sm font-semibold uppercase tracking-widest text-gold mb-3">
              Common Questions
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-navy leading-tight mb-4">
              Things people<br />
              <em>always ask.</em>
            </h2>
            <p className="text-foreground/60 text-base leading-relaxed mb-6">
              If you don't see your question here, call us, send a message through
              the portal, or schedule a free consultation.
            </p>
            <a
              href="/contact#schedule"
              className="inline-flex items-center gap-2 rounded-md bg-navy px-6 py-3 text-sm font-semibold text-white hover:bg-navy-dark transition-colors"
            >
              Schedule a free call →
            </a>
          </div>

          {/* Right: accordion */}
          <div className="bg-white rounded-2xl border border-border px-6 divide-y-0">
            {faqs.map((faq) => (
              <FaqItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
