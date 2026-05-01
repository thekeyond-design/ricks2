"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

const COOKIE = "ricks_marketing_measurement"

function hasMeasurementEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()
  )
}

function readConsentCookie(): boolean | null {
  if (typeof document === "undefined") return null
  const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))
  const v = m?.[1]
  if (v === "1") return true
  if (v === "0") return false
  return null
}

function writeConsentCookie(accepted: boolean) {
  const maxAge = 60 * 60 * 24 * 180
  document.cookie = `${COOKIE}=${accepted ? "1" : "0"};path=/;max-age=${maxAge};SameSite=Lax`
}

function injectMeasurementScripts() {
  const ga = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()
  if (ga && !document.getElementById("ricks-ga-lib")) {
    const lib = document.createElement("script")
    lib.id = "ricks-ga-lib"
    lib.async = true
    lib.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`
    document.head.appendChild(lib)
    const cfg = document.createElement("script")
    cfg.id = "ricks-ga-config"
    cfg.textContent = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(ga)}, { anonymize_ip: true });
`
    document.head.appendChild(cfg)
  }

  const pixel = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()
  if (pixel && !document.getElementById("ricks-fbq-root")) {
    const root = document.createElement("script")
    root.id = "ricks-fbq-root"
    root.textContent = `
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init',${JSON.stringify(pixel)});fbq('track','PageView');
`
    document.head.appendChild(root)
  }
}

/**
 * Optional analytics / ads tags — only loads after explicit opt-in and when public env IDs exist.
 */
export function MarketingConsentGate() {
  const [mounted, setMounted] = useState(false)
  const [showBar, setShowBar] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (!hasMeasurementEnv()) return
    const existing = readConsentCookie()
    if (existing === true) injectMeasurementScripts()
    else if (existing === null) setShowBar(true)
  }, [])

  function accept() {
    writeConsentCookie(true)
    setShowBar(false)
    injectMeasurementScripts()
  }

  function decline() {
    writeConsentCookie(false)
    setShowBar(false)
  }

  if (!mounted || !hasMeasurementEnv() || !showBar) return null

  return (
    <div
      role="dialog"
      aria-label="Marketing measurement"
      className="fixed inset-x-0 bottom-0 z-[100] border-t border-border bg-navy px-4 py-3 text-white shadow-[0_-8px_32px_rgba(0,0,0,0.2)]"
    >
      <div className="container mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-white/90 sm:text-sm">
          We use optional analytics and advertising pixels to measure marketing performance. Nothing loads until you
          choose. See our{" "}
          <Link href="/privacy" className="font-semibold text-gold underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={decline}
            className="rounded-md border border-white/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={accept}
            className="rounded-md bg-gold px-3 py-1.5 text-xs font-semibold text-white hover:bg-gold-light"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  )
}
