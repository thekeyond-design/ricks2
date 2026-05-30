"use client"

import { useState } from "react"
import { Check, Copy, Share2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function InviteLinkActions({
  url,
  shareTitle = "Rick Accounting portal invite",
  shareText = "Use this secure link to create your client portal account.",
  className,
}: {
  url: string
  shareTitle?: string
  shareText?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* fallback: user can select from readonly field */
    }
  }

  async function shareLink() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url })
        return
      } catch {
        /* user cancelled or share failed */
      }
    }
    await copyLink()
  }

  return (
    <div className={cn("flex flex-col gap-2 sm:flex-row", className)}>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 transition hover:border-[#1B3D72]/30 hover:bg-slate-50"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <button
        type="button"
        onClick={shareLink}
        className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1B3D72] px-3 text-sm font-semibold text-white transition hover:bg-[#122B54]"
      >
        <Share2 className="h-4 w-4" />
        Share
      </button>
    </div>
  )
}
