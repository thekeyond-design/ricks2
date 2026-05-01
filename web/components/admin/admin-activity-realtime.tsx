"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

type ToastItem = { id: string; message: string }

export function AdminActivityRealtime() {
  const router = useRouter()
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  useEffect(() => {
    function pushToast(message: string) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      setToasts((t) => [...t, { id, message }])
      const tid = setTimeout(() => {
        setToasts((t) => t.filter((x) => x.id !== id))
        timers.current.delete(id)
      }, 6500)
      timers.current.set(id, tid)
      router.refresh()
    }

    const supabase = createClient()
    const channel = supabase
      .channel("admin-activity-v2")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "documents" },
        () => pushToast("New client document uploaded")
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as { sender_role?: string }
          if (row.sender_role !== "client") return
          pushToast("New message from a client")
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "agent_runs" },
        (payload) => {
          const row = payload.new as { status?: string }
          if (row.status === "completed") {
            pushToast("An agent run finished — review output in the client folder")
          }
          if (row.status === "failed") {
            pushToast("An agent run failed — check Agent operations")
          }
        }
      )
      .subscribe()

    return () => {
      timers.current.forEach((t) => clearTimeout(t))
      timers.current.clear()
      void supabase.removeChannel(channel)
    }
  }, [router])

  function dismiss(id: string) {
    const t = timers.current.get(id)
    if (t) clearTimeout(t)
    timers.current.delete(id)
    setToasts((x) => x.filter((i) => i.id !== id))
  }

  if (toasts.length === 0) return null

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[120] flex w-full max-w-sm flex-col gap-2 sm:right-6 sm:top-6">
      {toasts.map((t, i) => (
        <div
          key={t.id}
          style={{ animationDelay: `${i * 40}ms` }}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-xl border border-white/25",
            "bg-white/55 px-4 py-3 shadow-lg backdrop-blur-[10px] backdrop-saturate-150",
            "animate-in slide-in-from-right-4 fade-in duration-300"
          )}
        >
          <p className="flex-1 text-sm font-medium text-slate-900">{t.message}</p>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-900/5 hover:text-slate-800"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
