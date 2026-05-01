import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

const SEGMENT_RE = /^[a-zA-Z0-9_-]{16,128}$/

function staffSegmentFromEnv(): string | null {
  const s = process.env.STAFF_CONSOLE_SEGMENT?.trim()
  if (!s || !SEGMENT_RE.test(s)) return null
  return s
}

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // Legacy /admin URL is disabled (staff console uses /console/{segment}/admin/...).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return new NextResponse(null, { status: 404 })
  }

  const staffSeg = staffSegmentFromEnv()

  if (pathname.startsWith("/console/")) {
    if (!staffSeg) {
      return new NextResponse(null, { status: 404 })
    }
    const prefix = `/console/${staffSeg}/`
    if (!pathname.startsWith(prefix)) {
      return new NextResponse(null, { status: 404 })
    }

    const signInPath = `${prefix}sign-in`
    const isSignIn = pathname === signInPath

    if (!user && pathname.startsWith(`${prefix}admin`) && !isSignIn) {
      const url = request.nextUrl.clone()
      url.pathname = signInPath
      url.searchParams.set("next", `${pathname}${request.nextUrl.search}`)
      return NextResponse.redirect(url)
    }
  }

  if (!user && pathname.startsWith("/portal")) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("redirect", pathname)
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: ["/portal/:path*", "/admin/:path*", "/console/:path*", "/api/portal/:path*"],
}
