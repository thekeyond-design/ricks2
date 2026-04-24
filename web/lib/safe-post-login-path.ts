/** Default destination after email/password sign-in or OAuth callback. */
export const DEFAULT_POST_LOGIN_PATH = "/portal/dashboard"

/**
 * Same-origin relative path only, safe for `redirect()` and `NextResponse.redirect(new URL(path, origin))`.
 * Blocks open redirects (e.g. `//evil.com`, backslashes, schemes, control chars).
 */
export function sanitizePostLoginPath(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_POST_LOGIN_PATH

  let s = raw.trim()
  if (!s) return DEFAULT_POST_LOGIN_PATH

  try {
    s = decodeURIComponent(s)
  } catch {
    return DEFAULT_POST_LOGIN_PATH
  }

  s = s.trim()
  if (!s) return DEFAULT_POST_LOGIN_PATH
  if (!s.startsWith("/") || s.startsWith("//")) return DEFAULT_POST_LOGIN_PATH
  if (s.includes("\\")) return DEFAULT_POST_LOGIN_PATH
  if (/[\u0000-\u001f\u007f]/.test(s)) return DEFAULT_POST_LOGIN_PATH
  if (s.includes("://")) return DEFAULT_POST_LOGIN_PATH
  if (/[\u202e\u200e\u200f]/.test(s)) return DEFAULT_POST_LOGIN_PATH

  return s
}
