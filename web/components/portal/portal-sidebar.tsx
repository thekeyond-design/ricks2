"use client"

import Link from "next/link"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { LayoutGrid, Menu, X } from "lucide-react"
import { cn } from "@/lib/utils"

const portalLinks = [
  { label: "Dashboard", href: "/portal/dashboard" },
  { label: "Upload Docs", href: "/portal/upload" },
  { label: "Organizer", href: "/portal/organizer" },
  { label: "Status", href: "/portal/status" },
  { label: "Agent Updates", href: "/portal/agent-status" },
  { label: "Messages", href: "/portal/messages" },
  { label: "Schedule", href: "/portal/schedule" },
]

function linkClass(pathname: string, href: string) {
  const active = pathname === href || pathname.startsWith(`${href}/`)
  return cn(
    "block rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    active
      ? "bg-gold-pale text-navy font-semibold"
      : "text-navy/75 hover:bg-navy/5 hover:text-navy"
  )
}

function userInitials(user: User): string {
  const meta = user.user_metadata as { full_name?: string } | undefined
  const name = typeof meta?.full_name === "string" ? meta.full_name : ""
  if (name.trim()) {
    const parts = name.trim().split(/\s+/)
    const a = parts[0]?.[0] ?? ""
    const b = parts[1]?.[0] ?? ""
    return (a + b).toUpperCase() || "?"
  }
  return (user.email ?? "?").slice(0, 2).toUpperCase()
}

export function PortalSidebar({ user, staffConsoleHref }: { user: User; staffConsoleHref?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  const aside = (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-56 flex-col border-r border-navy/10 bg-white shadow-[4px_0_24px_rgba(27,61,114,0.06)] transition-transform duration-200 lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}
    >
      <div className="border-b border-navy/10 px-4 py-4">
        <Link href="/" className="flex items-center gap-2 text-navy hover:text-gold transition-colors">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-xs font-bold text-white">
            RA
          </span>
          <span className="text-sm font-semibold leading-tight">Rick Accounting</span>
        </Link>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-navy/45">Client portal</p>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {portalLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={linkClass(pathname, link.href)}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="border-t border-navy/10 p-3 space-y-2">
        {staffConsoleHref ? (
          <Link
            href={staffConsoleHref}
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-navy/20 bg-navy/[0.03] px-3 py-2 text-xs font-semibold text-navy transition-colors hover:border-navy/35 hover:bg-navy/5"
          >
            <LayoutGrid className="h-3.5 w-3.5 opacity-80" />
            Staff workspace
          </Link>
        ) : null}
        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy/10 text-[10px] font-bold text-navy">
            {userInitials(user)}
          </div>
          <p className="min-w-0 flex-1 truncate text-[10px] text-muted-foreground" title={user.email ?? undefined}>
            {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="w-full rounded-lg border border-border py-2 text-xs font-semibold text-foreground hover:border-gold hover:text-gold"
        >
          Sign out
        </button>
      </div>
    </aside>
  )

  return (
    <>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-navy/10 bg-white/95 px-4 shadow-sm backdrop-blur lg:hidden">
        <Link href="/" className="text-sm font-semibold text-navy">
          Rick Accounting
        </Link>
        <button
          type="button"
          className="rounded-md p-2 text-navy hover:bg-navy/5"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-navy/20 backdrop-blur-sm lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      ) : null}
      {aside}
    </>
  )
}
