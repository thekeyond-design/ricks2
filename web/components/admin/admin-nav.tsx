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
    "block rounded-md border-l-2 border-transparent px-3 py-2.5 text-sm font-medium transition-colors",
    active
      ? "border-l-[#A98A5A] bg-white/5 text-white"
      : "text-slate-300 hover:bg-white/5 hover:text-white"
  )
}

function userAvatarSrc(user: User): string | null {
  const m = user.user_metadata as { avatar_url?: string } | undefined
  return typeof m?.avatar_url === "string" && m.avatar_url.startsWith("http") ? m.avatar_url : null
}

function userInitials(user: User): string {
  const meta = user.user_metadata as { full_name?: string } | undefined
  const name = typeof meta?.full_name === "string" ? meta.full_name : ""
  if (name.trim()) {
    const parts = name.trim().split(/\s+/)
    const a = parts[0]?.[0] ?? ""
    const b = parts[1]?.[0] ?? ""
    return (a + b).toUpperCase() || "RA"
  }
  const e = user.email ?? "?"
  return e.slice(0, 2).toUpperCase()
}

export function AdminNav({ user }: { user: User }) {
  const router = useRouter()
  const pathname = usePathname()
  const adminBase = staffAdminBaseFromPathname(pathname)
  const avatarUrl = userAvatarSrc(user)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <aside className="flex w-60 min-h-screen shrink-0 flex-col border-r border-slate-800 bg-[#0F172A] text-slate-100">
      <div className="border-b border-slate-800 px-5 py-5">
        <p className="text-sm font-semibold tracking-wide text-white">Rick Accounting</p>
        <p className="mt-1 text-xs text-slate-400">Staff Portal</p>
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-4">
        {adminLinkSuffixes.map((link) => {
          const href = `${adminBase}${link.suffix}`
          return (
            <Link key={link.suffix} href={href} className={linkClass(pathname, href)}>
              {link.label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-slate-800 px-3 py-3">
        <Link
          href="/portal/dashboard"
          className="flex h-9 w-full items-center justify-center rounded-md border border-slate-600/90 bg-transparent px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:bg-white/5 hover:text-white"
        >
          Switch to Client View
        </Link>
      </div>

      <div className="border-t border-slate-800 p-4">
        <div className="flex items-center gap-3">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- staff may use arbitrary OAuth avatar hosts
            <img
              src={avatarUrl}
              alt=""
              className="h-9 w-9 rounded-full border border-slate-600 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-600 bg-slate-800 text-[11px] font-semibold text-slate-200">
              {userInitials(user)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] leading-tight text-slate-500" title={user.email ?? undefined}>
              {user.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 w-full rounded-md border border-slate-700 px-3 py-2 text-left text-xs font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}
