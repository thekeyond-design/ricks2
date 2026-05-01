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
  { label: "Invites", suffix: "/access-invites" },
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
      ? "border-l-[#C4A574] bg-white/10 text-white"
      : "text-sky-100/85 hover:bg-white/[0.07] hover:text-white"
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
    <aside className="flex w-60 min-h-screen shrink-0 flex-col border-r border-[#2d4a73] bg-[#1B3D72] text-slate-100 shadow-[4px_0_24px_rgba(18,43,84,0.12)]">
      <div className="border-b border-[#2d4a73] px-5 py-5">
        <p className="text-sm font-semibold tracking-wide text-white">Rick Accounting</p>
        <p className="mt-1 text-xs text-sky-100/70">Staff workspace</p>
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

      <div className="border-t border-[#2d4a73] px-3 py-3">
        <Link
          href="/portal/dashboard"
          className="flex h-9 w-full items-center justify-center rounded-md border border-white/20 bg-[#122B54]/60 px-3 text-xs font-semibold text-white transition-colors hover:border-white/35 hover:bg-[#122B54]"
        >
          Switch to client portal
        </Link>
      </div>

      <div className="border-t border-[#2d4a73] p-4">
        <div className="flex items-center gap-3">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- staff may use arbitrary OAuth avatar hosts
            <img
              src={avatarUrl}
              alt=""
              className="h-9 w-9 rounded-full border border-white/25 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#122B54] text-[11px] font-semibold text-sky-100">
              {userInitials(user)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] leading-tight text-sky-100/55" title={user.email ?? undefined}>
              {user.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 w-full rounded-md border border-white/20 px-3 py-2 text-left text-xs font-medium text-sky-100/90 transition-colors hover:bg-white/10 hover:text-white"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}
