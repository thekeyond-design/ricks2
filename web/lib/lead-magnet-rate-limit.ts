const WINDOW_MS = 10 * 60 * 1000
const MAX_IN_WINDOW = 20
const MAX_TRACKED_IPS = 4000

const buckets = new Map<string, number[]>()

function pruneBucket(ts: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS
  return ts.filter((t) => t > cutoff)
}

export function leadMagnetRateLimitOk(ipKey: string, now = Date.now()): boolean {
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

