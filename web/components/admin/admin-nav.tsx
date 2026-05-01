"use client"

import Link from "next/link"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"

const adminLinkSuffixes = [
  { label: "Dashboard", suffix: "/dashboard" },
  { label: "Clients", suffix: "/clients" },
  { label: "Queue", suffix: "/queue" },
  { label: "Agents", suffix: "/agents" },
  { label: "Documents", suffix: "/documents" },
  { label: "Settings", suffix: "/settings" },
]

function staffAdminBaseFromPathname(pathname: string): string {
  const m = pathname.match(/^(\/console\/[^/]+\/admin)(?=\/|$)/)
  return m?.[1] ?? ""
}

function linkClass(pathname: string, href: string) {
  const active = pathname === href || pathname.startsWith(`${href}/`)
  return cn(
    "block rounded-md px-3 py-2 text-sm font-medium transition-colors",
    active
      ? "bg-primary-foreground/15 text-primary-foreground"
      : "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
  )
}

export function AdminNav({ user }: { user: User }) {
  const router = useRouter()
  const pathname = usePathname()
  const adminBase = staffAdminBaseFromPathname(pathname)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <aside className="flex w-56 min-h-screen shrink-0 flex-col border-r bg-primary text-primary-foreground">
      <div className="border-b border-primary-foreground/20 p-4">
        <p className="text-sm font-semibold">Rick Accounting</p>
        <p className="mt-0.5 text-xs text-primary-foreground/60">Staff Portal</p>
      </div>

      <nav className="flex-1 space-y-0.5 p-3">
        {adminLinkSuffixes.map((link) => {
          const href = `${adminBase}${link.suffix}`
          return (
            <Link key={link.suffix} href={href} className={linkClass(pathname, href)}>
              {link.label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-primary-foreground/20 px-3 py-2">
        <Link
          href="/portal/dashboard"
          className="block rounded-md px-3 py-2 text-sm font-medium text-primary-foreground/90 hover:bg-primary-foreground/10"
        >
          Client portal
        </Link>
      </div>

      <div className="border-t border-primary-foreground/20 p-4">
        <p className="truncate text-xs text-primary-foreground/60">{user.email}</p>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-2 w-full rounded-md border border-primary-foreground/25 px-3 py-2 text-left text-xs font-medium text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}
