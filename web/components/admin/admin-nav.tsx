"use client"

import Link from "next/link"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"

const adminLinks = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Clients", href: "/admin/clients" },
  { label: "Queue", href: "/admin/queue" },
  { label: "Agents", href: "/admin/agents" },
  { label: "Documents", href: "/admin/documents" },
  { label: "Settings", href: "/admin/settings" },
]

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
        {adminLinks.map((link) => (
          <Link key={link.href} href={link.href} className={linkClass(pathname, link.href)}>
            {link.label}
          </Link>
        ))}
      </nav>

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
