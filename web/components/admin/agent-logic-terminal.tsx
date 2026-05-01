"use client"

import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"

type Run = {
  id: string
  created_at: string
  status: string
  input_payload: Record<string, unknown> | null
  output_payload: Record<string, unknown> | null
  error_message: string | null
}

export function AgentLogicTerminal({ runs }: { runs: Run[] }) {
  const [selectedId, setSelectedId] = useState(runs[0]?.id ?? "")

  const selected = useMemo(
    () => runs.find((r) => r.id === selectedId) ?? runs[0] ?? null,
    [runs, selectedId]
  )

  const blob = useMemo(() => {
    if (!selected) return ""
    const payload = {
      run_id: selected.id,
      status: selected.status,
      error_message: selected.error_message,
      input: selected.input_payload,
      output: selected.output_payload,
    }
    try {
      return JSON.stringify(payload, null, 2)
    } catch {
      return String(selected.output_payload)
    }
  }, [selected])

  if (runs.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-zinc-950 px-4 py-10 text-center text-sm text-slate-500">
        No agent runs yet. Deploy an automation from the Operations tab to see raw model output here.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-zinc-950 shadow-inner">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-3 py-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Run</span>
        <select
          value={selected?.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="max-w-full flex-1 rounded-md border border-slate-700 bg-zinc-900 px-2 py-1 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-emerald-500/50"
        >
          {runs.map((r) => (
            <option key={r.id} value={r.id}>
              {new Date(r.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} · {r.status}
            </option>
          ))}
        </select>
      </div>
      <pre
        className={cn(
          "max-h-[min(520px,55vh)] overflow-auto p-4 text-[11px] leading-relaxed",
          "font-mono text-emerald-400/95",
          "selection:bg-emerald-500/30"
        )}
      >
        {blob}
      </pre>
      {selected?.error_message ? (
        <div className="border-t border-slate-800 bg-rose-950/40 px-4 py-2 text-xs font-mono text-rose-300/95">
          {selected.error_message}
        </div>
      ) : null}
    </div>
  )
}
