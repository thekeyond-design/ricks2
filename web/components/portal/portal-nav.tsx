"use client"

import Link from "next/link"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { Menu, X } from "lucide-react"
import { cn } from "@/lib/utils"

const portalLinks = [
  { label: "Dashboard", href: "/portal/dashboard" },
  { label: "Upload Docs", href: "/portal/upload" },
  { label: "Organizer", href: "/portal/organizer" },
  { label: "Status", href: "/portal/status" },
  { label: "Messages", href: "/portal/messages" },
  { label: "Schedule", href: "/portal/schedule" },
]

function linkClass(pathname: string, href: string) {
  const active = pathname === href || pathname.startsWith(`${href}/`)
  return cn(
    "rounded-md px-3 py-2 text-sm font-medium transition-colors",
    active ? "bg-gold-pale text-navy font-semibold" : "text-foreground/70 hover:bg-secondary hover:text-foreground"
  )
}

export function PortalNav({ user, staffConsoleHref }: { user: User; staffConsoleHref?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="h-0.5 w-full bg-gradient-to-r from-navy via-gold/80 to-navy" aria-hidden />
      <div className="container mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <div className="flex min-w-0 flex-1 items-center gap-4 md:gap-6">
          <Link href="/" className="shrink-0 text-sm font-semibold text-navy hover:text-gold transition-colors">
            Rick Accounting
          </Link>
          <nav className="hidden md:flex flex-wrap items-center gap-0.5">
            {portalLinks.map((link) => (
              <Link key={link.href} href={link.href} className={linkClass(pathname, link.href)}>
                {link.label}
              </Link>
            ))}
            {staffConsoleHref ? (
              <Link
                href={staffConsoleHref}
                className="rounded-md px-3 py-2 text-sm font-medium text-gold hover:bg-gold-pale hover:text-navy"
              >
                Staff console
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          <span className="hidden max-w-[180px] truncate text-xs text-muted-foreground sm:block lg:max-w-[240px]">
            {user.email}
          </span>
          <button
            type="button"
            className="md:hidden rounded-md p-2 text-foreground/70 hover:bg-secondary hover:text-foreground"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="hidden rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:border-gold hover:text-gold md:inline-flex"
          >
            Sign out
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-border bg-white px-4 pb-4 md:hidden">
          <nav className="flex flex-col gap-0.5 pt-3">
            {portalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={cn(linkClass(pathname, link.href), "py-2.5")}
              >
                {link.label}
              </Link>
            ))}
            {staffConsoleHref ? (
              <Link
                href={staffConsoleHref}
                onClick={() => setMenuOpen(false)}
                className="py-2.5 text-sm font-semibold text-gold hover:text-navy"
              >
                Staff console
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                void handleSignOut()
              }}
              className="mt-2 rounded-md border border-border py-2.5 text-center text-sm font-semibold text-foreground hover:bg-secondary"
            >
              Sign out
            </button>
          </nav>
        </div>
      )}
    </header>
  )
}
