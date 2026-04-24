/**
 * Best-effort per-IP limiter (in-memory per server instance).
 * On Vercel/serverless, use Upstash or similar for shared limits across instances.
 */

const WINDOW_MS = 10 * 60 * 1000
const MAX_IN_WINDOW = 24
const MAX_TRACKED_IPS = 4000

const buckets = new Map<string, number[]>()

function pruneBucket(ts: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS
  return ts.filter((t) => t > cutoff)
}

export function intakeSnapshotRateLimitOk(ipKey: string, now = Date.now()): boolean {
  let ts = buckets.get(ipKey)
  if (!ts) {
    ts = []
    buckets.set(ipKey, ts)
  }

  const pruned = pruneBucket(ts, now)
  if (pruned.length >= MAX_IN_WINDOW) {
    buckets.set(ipKey, pruned)
    return false
  }

  pruned.push(now)
  buckets.set(ipKey, pruned)

  if (buckets.size > MAX_TRACKED_IPS) {
    const drop = Math.ceil(buckets.size / 2)
    let i = 0
    for (const k of buckets.keys()) {
      buckets.delete(k)
      i += 1
      if (i >= drop) break
    }
  }

  return true
}

export function clientIpFromRequest(req: Request): string {
  const xf = req.headers.get("x-forwarded-for")
  if (xf) {
    const first = xf.split(",")[0]?.trim()
    if (first) return first
  }
  const realIp = req.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp
  return "unknown"
}
