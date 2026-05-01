"use client"

import { useEffect, useState } from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

const STORAGE_KEY = "ricks-admin-security-checklist-v1"

export function SecurityChecklistPanel({ items }: { items: string[] }) {
  const [checked, setChecked] = useState<boolean[]>(() => items.map(() => false))

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as unknown
      if (!Array.isArray(parsed)) return
      setChecked(
        items.map((_, i) => parsed[i] === true)
      )
    } catch {
      /* ignore */
    }
  }, [items])

  function setAt(index: number, next: boolean) {
    setChecked((prev) => {
      const copy = items.map((_, i) => {
        if (i === index) return next
        return i < prev.length ? !!prev[i] : false
      })
      localStorage.setItem(STORAGE_KEY, JSON.stringify(copy))
      return copy
    })
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[#F3F4F6] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
      <div className="border-b border-[#F3F4F6] px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">Security &amp; launch checklist</h2>
        <p className="mt-1 text-xs text-slate-500">
          Track seasonal readiness. Progress is saved in this browser only.
        </p>
      </div>
      <ul className="divide-y divide-[#F3F4F6]">
        {items.map((item, i) => {
          const isChecked = checked[i] === true
          return (
            <li key={item} className="flex gap-3 px-5 py-3.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => setAt(i, !isChecked)}
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-slate-400/90 transition-[background-color,border-color] duration-200 ease-out",
                  isChecked && "border-emerald-900/85 bg-emerald-900/90"
                )}
              >
                {isChecked ? <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} aria-hidden /> : null}
              </button>
              <p
                className={cn(
                  "min-w-0 flex-1 text-sm leading-relaxed transition-[color,text-decoration-color] duration-200 ease-out",
                  isChecked ? "text-[#9CA3AF] line-through decoration-[#9CA3AF]/80" : "text-slate-700"
                )}
              >
                {item}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
