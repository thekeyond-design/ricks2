/**
 * Obfuscated staff console URLs: `/console/{STAFF_CONSOLE_SEGMENT}/admin/...`
 * Set `STAFF_CONSOLE_SEGMENT` to a long random value (same in every deploy environment).
 */

const SEGMENT_RE = /^[a-zA-Z0-9_-]{16,128}$/

export function getStaffConsoleSegment(): string {
  const s = process.env.STAFF_CONSOLE_SEGMENT?.trim()
  if (!s || !SEGMENT_RE.test(s)) {
    throw new Error(
      "STAFF_CONSOLE_SEGMENT must be set to a random string (16–128 chars: letters, digits, _ or -). Example: openssl rand -hex 16"
    )
  }
  return s
}

/** Validate dynamic route param matches env (blocks URL guessing). */
export function assertStaffConsoleSegmentParam(param: string): void {
  const expected = getStaffConsoleSegment()
  if (param !== expected) {
    throw new Error("staff_console_segment_mismatch")
  }
}

/** Prefix through `/admin`, e.g. `/console/abc.../admin` */
export function getStaffAdminBasePath(): string {
  return `/console/${getStaffConsoleSegment()}/admin`
}

/** e.g. `/console/.../admin/dashboard` */
export function staffAdminPage(pathAfterAdmin: string): string {
  const base = getStaffAdminBasePath()
  const p = pathAfterAdmin.startsWith("/") ? pathAfterAdmin : `/${pathAfterAdmin}`
  return `${base}${p}`
}

/** Staff-only sign-in (obfuscated path). */
export function staffSignInUrl(nextPath?: string): string {
  const seg = getStaffConsoleSegment()
  const dest = nextPath?.trim() || staffAdminPage("/dashboard")
  return `/console/${seg}/sign-in?next=${encodeURIComponent(dest)}`
}
