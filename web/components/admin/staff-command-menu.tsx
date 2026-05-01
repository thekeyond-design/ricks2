"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { FileText, FolderOpen, Loader2, Search } from "lucide-react"
import { cn } from "@/lib/utils"

type Hit = { id: string; title: string; subtitle: string; href: string }

function staffAdminBaseFromPathname(pathname: string): string {
  const m = pathname.match(/^(\/console\/[^/]+\/admin)(?=\/|$)/)
  return m?.[1] ?? ""
}

export function StaffCommandMenu() {
  const pathname = usePathname()
  const adminBase = staffAdminBaseFromPathname(pathname)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [loading, setLoading] = useState(false)
  const [clients, setClients] = useState<Hit[]>([])
  const [documents, setDocuments] = useState<Hit[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const runSearch = useCallback(async (term: string) => {
    if (term.trim().length < 2) {
      setClients([])
      setDocuments([])
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/staff/search?q=${encodeURIComponent(term.trim())}`)
      if (!res.ok) return
      const data = (await res.json()) as { clients?: Hit[]; documents?: Hit[] }
      setClients(data.clients ?? [])
      setDocuments(data.documents ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => void runSearch(q), 180)
    return () => clearTimeout(t)
  }, [q, runSearch])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    if (open) {
      setQ("")
      setClients([])
      setDocuments([])
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  if (!adminBase) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full max-w-sm items-center gap-2 rounded-lg border border-[#2d4a73]/90 bg-[#122B54]/35 px-3 py-2 text-left text-xs text-sky-100/75 transition-colors hover:border-[#3d5a83] hover:bg-[#122B54]/55"
      >
        <Search className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
        <span className="flex-1 truncate">Search clients &amp; documents…</span>
        <kbd className="hidden rounded border border-white/20 bg-[#1B3D72]/80 px-1.5 py-0.5 font-mono text-[10px] text-sky-100/80 sm:inline">
          ⌘K
        </kbd>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[200] flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Command search"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            aria-label="Close"
            onClick={() => setOpen(false)}
          />
          <div
            className={cn(
              "relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/20",
              "bg-white/65 shadow-2xl backdrop-blur-xl backdrop-saturate-150",
              "ring-1 ring-black/5"
            )}
          >
            <div className="flex items-center gap-2 border-b border-slate-200/60 px-3 py-2">
              <Search className="h-4 w-4 text-slate-500" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Jump to a client or document…"
                className="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-500"
              />
              {loading ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : null}
            </div>
            <div className="max-h-[min(60vh,420px)] overflow-y-auto py-2">
              {q.trim().length < 2 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">Type at least 2 characters.</p>
              ) : clients.length === 0 && documents.length === 0 && !loading ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">No matches.</p>
              ) : (
                <>
                  {clients.length > 0 ? (
                    <div className="px-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Clients
                      </p>
                      <ul className="space-y-0.5">
                        {clients.map((c) => (
                          <li key={c.id}>
                            <Link
                              href={c.href}
                              onClick={() => setOpen(false)}
                              className="flex items-start gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-slate-900/5"
                            >
                              <FolderOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                              <span className="min-w-0">
                                <span className="block font-medium text-slate-900">{c.title}</span>
                                <span className="block text-xs text-slate-500">{c.subtitle}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {documents.length > 0 ? (
                    <div className="mt-2 px-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Documents
                      </p>
                      <ul className="space-y-0.5">
                        {documents.map((d) => (
                          <li key={d.id}>
                            <Link
                              href={d.href}
                              onClick={() => setOpen(false)}
                              className="flex items-start gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-slate-900/5"
                            >
                              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                              <span className="min-w-0">
                                <span className="block font-medium text-slate-900">{d.title}</span>
                                <span className="block text-xs text-slate-500">{d.subtitle}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
