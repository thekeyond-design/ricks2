"use client"

import { useState, useTransition } from "react"
import { saveInternalNotes } from "@/app/(admin)/console/[staffSegment]/admin/dashboard/actions"
import { Loader2, Save } from "lucide-react"

export function NotesEditor({ returnId, initialNotes }: { returnId: string; initialNotes: string | null }) {
  const [notes, setNotes]       = useState(initialNotes ?? "")
  const [saved, setSaved]       = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleSave() {
    startTransition(async () => {
      await saveInternalNotes(returnId, notes)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    })
  }

  return (
    <div className="space-y-2">
      <textarea
        value={notes}
        onChange={(e) => { setNotes(e.target.value); setSaved(false) }}
        rows={4}
        placeholder="Internal notes — never visible to the client. Use this for prep reminders, flags, or agent handoff context."
        className="w-full rounded-lg border border-input bg-white px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1"
      />
      <div className="flex items-center justify-end gap-2">
        {saved && <span className="text-xs text-emerald-600">Saved</span>}
        <button
          onClick={handleSave}
          disabled={isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy/90 transition-colors disabled:opacity-60"
        >
          {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
          Save notes
        </button>
      </div>
    </div>
  )
}
