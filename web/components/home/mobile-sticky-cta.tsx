"use client"

import Link from "next/link"
import { Calendar, ArrowRight } from "lucide-react"

export function MobileStickyCta() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex gap-0 border-t border-border bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.08)] sm:hidden">
      <Link
        href="/contact#schedule"
        className="flex-1 flex items-center justify-center gap-1.5 py-4 text-sm font-semibold text-navy border-r border-border hover:bg-secondary transition-colors"
      >
        <Calendar className="w-4 h-4" />
        Schedule
      </Link>
      <Link
        href="/get-started"
        className="flex-1 flex items-center justify-center gap-1.5 py-4 text-sm font-semibold text-white bg-gold hover:bg-gold-light transition-colors"
      >
        Get Started
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  )
}
