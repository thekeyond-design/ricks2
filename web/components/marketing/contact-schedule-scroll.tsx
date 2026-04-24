"use client"

import { useEffect } from "react"

type Props = { focusSchedule: boolean }

export function ContactScheduleScroll({ focusSchedule }: Props) {
  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash : ""
    const shouldScroll = focusSchedule || hash === "#schedule"
    if (!shouldScroll) return

    const scroll = () => {
      document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    requestAnimationFrame(scroll)
    const t = window.setTimeout(scroll, 150)
    window.history.replaceState({}, "", "/contact")
    return () => window.clearTimeout(t)
  }, [focusSchedule])

  return null
}
