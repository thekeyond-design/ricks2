"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

export function PortalMessageRealtime({ clientId }: { clientId: string }) {
  const router = useRouter()
  const [toast, setToast] = useState<string | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`messages-client-${clientId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `client_id=eq.${clientId}`,
        },
        (payload) => {
          const row = payload.new as { sender_role?: string; body?: string }
          if (row.sender_role !== "staff") return
          if (hideTimer.current) clearTimeout(hideTimer.current)
          setToast("New message from your preparer")
          hideTimer.current = setTimeout(() => setToast(null), 8000)
          router.refresh()
        }
      )
      .subscribe()

    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current)
      void supabase.removeChannel(channel)
    }
  }, [clientId, router])

  if (!toast) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[100] flex justify-center md:left-auto md:right-6 md:justify-end pointer-events-none">
      <div className="pointer-events-auto max-w-md rounded-xl border border-navy/15 bg-white px-4 py-3 text-sm font-medium text-navy shadow-lg">
        {toast}
        <button
          type="button"
          className="ml-3 text-xs font-semibold text-gold hover:underline"
          onClick={() => setToast(null)}
        >
          Dismiss
        </button>
      </div>
    </div>
  )
}
