/* ------------------------------------------------------------------ *
 * NOVA AI — sliding-window rate limiter
 *
 * Pure JS, no platform APIs, so the same implementation runs in the
 * browser (backed by localStorage) and in the server proxy (backed by a
 * Map). Every call is O(hits in window); the windows are small enough
 * that this stays cheap.
 *
 * Server note: state lives in process memory, so limits are per-instance.
 * Behind more than one replica, back this with Redis or your platform's
 * rate-limit primitive — otherwise the effective limit multiplies by the
 * number of instances.
 * ------------------------------------------------------------------ */

import { MIN_GAP_MS, RATE_WINDOWS } from './limits.js'

/**
 * @param {object} [options]
 * @param {Array<{name:string, ms:number, max:number}>} [options.windows]
 * @param {number} [options.minGapMs]  minimum spacing between two hits
 * @param {number} [options.maxKeys]   evict least-recently-seen past this
 */
export function createRateLimiter({
  windows = RATE_WINDOWS,
  minGapMs = MIN_GAP_MS,
  maxKeys = 10_000,
} = {}) {
  /** @type {Map<string, number[]>} key -> ascending hit timestamps */
  const hits = new Map()
  const longestMs = windows.reduce((max, w) => Math.max(max, w.ms), 0)

  /** Drop timestamps that have aged out of every window. */
  const prune = (stamps, now) => stamps.filter((t) => now - t < longestMs && t <= now)

  /** Bound memory under key churn (many IPs, or a spoofed header). */
  function evictIfNeeded() {
    if (hits.size <= maxKeys) return
    // Map preserves insertion order; the oldest keys are the front.
    const excess = hits.size - maxKeys
    let i = 0
    for (const key of hits.keys()) {
      if (i++ >= excess) break
      hits.delete(key)
    }
  }

  return {
    /**
     * Test a hit against the limits and, when allowed, record it.
     *
     * @param {string} key   caller identity (IP, session, "local")
     * @param {number} [now] injectable clock, for tests
     * @returns {{ok:boolean, reason?:string, retryAfterMs:number, remaining:number}}
     */
    consume(key, now = Date.now()) {
      const stamps = prune(hits.get(key) ?? [], now)

      if (minGapMs > 0 && stamps.length) {
        const since = now - stamps[stamps.length - 1]
        if (since < minGapMs) {
          return { ok: false, reason: 'too-fast', retryAfterMs: minGapMs - since, remaining: 0 }
        }
      }

      for (const w of windows) {
        const inWindow = stamps.filter((t) => now - t < w.ms)
        if (inWindow.length >= w.max) {
          // Room frees up when the oldest hit in this window ages out.
          const retryAfterMs = w.ms - (now - inWindow[0])
          return { ok: false, reason: w.name, retryAfterMs, remaining: 0 }
        }
      }

      stamps.push(now)
      // Re-insert so Map order tracks recency for eviction.
      hits.delete(key)
      hits.set(key, stamps)
      evictIfNeeded()

      const remaining = windows.reduce((min, w) => {
        const used = stamps.filter((t) => now - t < w.ms).length
        return Math.min(min, w.max - used)
      }, Infinity)

      return { ok: true, retryAfterMs: 0, remaining }
    },

    /** Current hit timestamps for a key — used to persist client state. */
    snapshot(key, now = Date.now()) {
      return prune(hits.get(key) ?? [], now)
    },

    /** Seed hit timestamps for a key — used to restore client state. */
    restore(key, stamps, now = Date.now()) {
      const clean = prune(
        (Array.isArray(stamps) ? stamps : []).filter((t) => Number.isFinite(t)).sort((a, b) => a - b),
        now,
      )
      if (clean.length) hits.set(key, clean)
      else hits.delete(key)
    },

    reset(key) {
      if (key === undefined) hits.clear()
      else hits.delete(key)
    },
  }
}

/** Human-readable reason for a blocked request. */
export function describeLimit(reason, retryAfterMs) {
  const secs = Math.max(1, Math.ceil(retryAfterMs / 1000))
  if (reason === 'too-fast') return `Slow down — try again in ${secs}s.`
  if (reason === 'minute') return `Rate limit reached (per-minute). Try again in ${secs}s.`
  if (reason === 'hour') {
    const mins = Math.max(1, Math.ceil(retryAfterMs / 60_000))
    return `Hourly limit reached. Try again in about ${mins} min.`
  }
  return `Rate limited. Try again in ${secs}s.`
}
