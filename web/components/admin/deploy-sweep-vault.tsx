"use client"

import { useState } from "react"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { revealEnvVariable } from "@/app/(admin)/console/[staffSegment]/admin/settings/actions"
import { cn } from "@/lib/utils"

export type VaultEnvRowDef = {
  envKey: string
  label: string
  hasValue: boolean
  /** Non-secret values provided by the server for local reveal only */
  inlinePlaintext?: string | null
  secret: boolean
}

const mono = "[font-family:var(--font-vault-mono),ui-monospace,SFMono-Regular,monospace]"

function maskPlaceholder(hasValue: boolean) {
  if (!hasValue) return "—"
  return "••••••••••••••••"
}

function VaultRow({ row }: { row: VaultEnvRowDef }) {
  const [revealed, setRevealed] = useState(false)
  const [remoteValue, setRemoteValue] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canToggle = row.hasValue

  async function handleRevealToggle() {
    if (!canToggle) return
    setError(null)

    if (row.secret) {
      if (revealed) {
        setRevealed(false)
        return
      }
      if (remoteValue !== null) {
        setRevealed(true)
        return
      }
      setPending(true)
      const res = await revealEnvVariable(row.envKey)
      setPending(false)
      if (!res.ok || res.value === undefined) {
        setError(res.error ?? "Could not load value")
        return
      }
      setRemoteValue(res.value)
      setRevealed(true)
      return
    }

    setRevealed((r) => !r)
  }

  const display =
    !row.hasValue
      ? "—"
      : !revealed
        ? maskPlaceholder(true)
        : row.secret
          ? (remoteValue ?? "")
          : (row.inlinePlaintext ?? "")

  return (
    <div className="flex flex-col gap-1.5 border-b border-slate-200/80 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{row.label}</p>
        <p
          className={cn(
            "mt-1 break-all text-[12px] leading-relaxed text-slate-800",
            mono,
            !row.hasValue && "text-slate-400"
          )}
        >
          {display || " "}
        </p>
        {error ? <p className="mt-1 text-[11px] text-rose-600">{error}</p> : null}
      </div>
      <button
        type="button"
        onClick={handleRevealToggle}
        disabled={!canToggle || pending}
        title={revealed ? "Hide value" : "Reveal value"}
        className={cn(
          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        )}
        aria-label={revealed ? "Hide value" : "Reveal value"}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

export function DeploySweepVault({
  rows,
}: {
  rows: VaultEnvRowDef[]
}) {
  return (
    <div
      className={cn(
        "rounded-xl px-4 py-2 sm:px-5",
        "bg-[#F8FAFC]",
        "shadow-[inset_0_1px_3px_rgba(15,23,42,0.05),inset_0_0_0_1px_rgba(148,163,184,0.16)]"
      )}
    >
      <div className="border-b border-slate-200/70 pb-3 pt-1">
        <h2 className="text-sm font-semibold text-slate-900">Deploy sweep</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          Read-only system variables. Values stay masked until you choose to reveal them. Edit in Vercel or Supabase —
          not here.
        </p>
      </div>
      <div className="max-h-[min(70vh,520px)] overflow-y-auto pr-1">
        {rows.map((row) => (
          <VaultRow key={row.envKey} row={row} />
        ))}
      </div>
    </div>
  )
}
