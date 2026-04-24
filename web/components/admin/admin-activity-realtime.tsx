"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

export function AdminActivityRealtime() {
  const router = useRouter()
  const [toast, setToast] = useState<string | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("admin-activity")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "documents" },
        () => {
          if (hideTimer.current) clearTimeout(hideTimer.current)
          setToast("New client document uploaded")
          hideTimer.current = setTimeout(() => setToast(null), 6000)
          router.refresh()
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as { sender_role?: string }
          if (row.sender_role !== "client") return
          if (hideTimer.current) clearTimeout(hideTimer.current)
          setToast("New message from a client")
          hideTimer.current = setTimeout(() => setToast(null), 6000)
          router.refresh()
        }
      )
      .subscribe()

    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current)
      void supabase.removeChannel(channel)
    }
  }, [router])

  if (!toast) return null

  return (
    <div className="fixed bottom-4 right-4 z-[100] max-w-sm rounded-xl border border-primary-foreground/20 bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg">
      {toast}
      <button type="button" className="ml-3 text-xs underline opacity-90 hover:opacity-100" onClick={() => setToast(null)}>
        Dismiss
      </button>
    </div>
  )
}
