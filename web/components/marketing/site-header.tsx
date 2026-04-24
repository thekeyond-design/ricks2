"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { ChevronDown, Menu, X } from "lucide-react"
import { cn } from "@/lib/utils"

const taxServicesItems = [
  { label: "Individual Tax", href: "/individual-tax" },
  { label: "Business Services", href: "/business-services" },
  { label: "Audit & Advisory", href: "/audit-advisory" },
  { label: "Advanced Planning", href: "/advanced-planning" },
] as const

const bookkeepingItems = [{ label: "Bookkeeping & Payroll", href: "/bookkeeping-payroll" }] as const

const simpleNav = [
  { label: "Pricing", href: "/pricing" },
  { label: "Resources", href: "/resources" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const

function navLinkClass(pathname: string, href: string) {
  const active = pathname === href || (href !== "/" && pathname.startsWith(href))
  return cn(
    "rounded-md px-3 py-2 text-sm font-medium transition-colors",
    active
      ? "bg-gold-pale text-navy font-semibold"
      : "text-foreground/65 hover:bg-secondary hover:text-navy"
  )
}

function groupActive(pathname: string, items: readonly { href: string }[]) {
  return items.some((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
}

type OpenMenu = "tax" | "books" | null

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
  const pathname = usePathname()
  const taxRef = useRef<HTMLDivElement>(null)
  const booksRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!openMenu) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (openMenu === "tax" && taxRef.current?.contains(t)) return
      if (openMenu === "books" && booksRef.current?.contains(t)) return
      setOpenMenu(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [openMenu])

  const taxActive = groupActive(pathname, taxServicesItems)
  const booksActive = groupActive(pathname, bookkeepingItems)

  const dropdownPanelClass =
    "absolute left-0 top-full z-50 mt-1 min-w-[220px] rounded-lg border border-border bg-white py-1 shadow-lg"

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 shadow-sm">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-sm"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded bg-navy text-white text-xs font-bold shrink-0">
            RA
          </div>
          <div className="leading-none">
            <p className="text-sm font-bold text-navy">Rick Accounting Inc.</p>
            <p className="text-[10px] text-muted-foreground font-medium tracking-wide">Thomasville, NC · Est. 1994</p>
          </div>
        </Link>

        <nav className="hidden md:flex flex-wrap items-center justify-end gap-0.5 lg:gap-1">
          <div className="relative" ref={taxRef}>
            <button
              type="button"
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                taxActive || openMenu === "tax"
                  ? "bg-gold-pale text-navy font-semibold"
                  : "text-foreground/65 hover:bg-secondary hover:text-navy"
              )}
              aria-expanded={openMenu === "tax"}
              aria-haspopup="menu"
              onClick={() => setOpenMenu((m) => (m === "tax" ? null : "tax"))}
            >
              Tax & Services
              <ChevronDown className={cn("h-4 w-4 transition-transform", openMenu === "tax" && "rotate-180")} />
            </button>
            {openMenu === "tax" && (
              <div className={dropdownPanelClass} role="menu">
                {taxServicesItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    className="block px-4 py-2.5 text-sm text-foreground hover:bg-secondary hover:text-navy"
                    onClick={() => setOpenMenu(null)}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={booksRef}>
            <button
              type="button"
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                booksActive || openMenu === "books"
                  ? "bg-gold-pale text-navy font-semibold"
                  : "text-foreground/65 hover:bg-secondary hover:text-navy"
              )}
              aria-expanded={openMenu === "books"}
              aria-haspopup="menu"
              onClick={() => setOpenMenu((m) => (m === "books" ? null : "books"))}
            >
              Bookkeeping
              <ChevronDown className={cn("h-4 w-4 transition-transform", openMenu === "books" && "rotate-180")} />
            </button>
            {openMenu === "books" && (
              <div className={dropdownPanelClass} role="menu">
                {bookkeepingItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    className="block px-4 py-2.5 text-sm text-foreground hover:bg-secondary hover:text-navy"
                    onClick={() => setOpenMenu(null)}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {simpleNav.map((item) => (
            <Link key={item.href} href={item.href} className={navLinkClass(pathname, item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/portal/dashboard"
            className="text-sm font-medium text-foreground/65 hover:text-navy transition-colors"
          >
            Client Login
          </Link>
          <Link
            href="/get-started"
            className="rounded-md bg-gold px-4 py-2 text-sm font-semibold text-white hover:bg-gold-light transition-colors shadow-sm"
          >
            Get Started
          </Link>
        </div>

        <button
          className="md:hidden rounded-md p-2 text-foreground/65 hover:text-navy hover:bg-secondary transition-colors"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-border bg-white px-4 pb-4">
          <nav className="flex flex-col gap-1 pt-3">
            <p className="px-3 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tax & Services</p>
            {taxServicesItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(navLinkClass(pathname, item.href), "py-2.5 pl-4")}
              >
                {item.label}
              </Link>
            ))}
            <p className="px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bookkeeping</p>
            {bookkeepingItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(navLinkClass(pathname, item.href), "py-2.5 pl-4")}
              >
                {item.label}
              </Link>
            ))}
            {simpleNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(navLinkClass(pathname, item.href), "py-2.5")}
              >
                {item.label}
              </Link>
            ))}
            <div className="border-t border-border mt-2 pt-3 flex flex-col gap-2">
              <Link
                href="/portal/dashboard"
                onClick={() => setMenuOpen(false)}
                className="rounded-md border-2 border-navy px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
              >
                Client Login
              </Link>
              <Link
                href="/get-started"
                onClick={() => setMenuOpen(false)}
                className="rounded-md bg-gold px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-gold-light transition-colors"
              >
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
