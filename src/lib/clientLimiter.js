/* ------------------------------------------------------------------ *
 * NOVA AI — browser-side rate limiting
 *
 * This is a UX guard, not a security control. It stops runaway retry
 * loops and accidental spam, and it gives immediate feedback instead of
 * a round-trip to a 429. Anyone can bypass it with devtools — the limit
 * that matters is the one in server/chatProxy.js.
 *
 * Hits persist to localStorage so a refresh does not hand out a fresh
 * budget.
 * ------------------------------------------------------------------ */

import { createRateLimiter, describeLimit } from '../../shared/rateLimiter.js'
import { storage } from './utils.js'

const KEY = 'nova.ratelimit'
const BUCKET = 'local'

const limiter = createRateLimiter()
limiter.restore(BUCKET, storage.get(KEY, []))

/**
 * Take one unit of budget.
 * @returns {{ok:boolean, message?:string, retryAfterMs:number, remaining:number}}
 */
export function consumeRateLimit() {
  const verdict = limiter.consume(BUCKET)
  // Persist on allow only: a rejected attempt costs no budget, so there
  // is nothing new to write.
  if (verdict.ok) storage.set(KEY, limiter.snapshot(BUCKET))
  return verdict.ok
    ? verdict
    : { ...verdict, message: describeLimit(verdict.reason, verdict.retryAfterMs) }
}

/** Remaining sends in the tightest window, for UI display. */
export function rateLimitRemaining() {
  const stamps = limiter.snapshot(BUCKET)
  return { used: stamps.length }
}

export function resetRateLimit() {
  limiter.reset(BUCKET)
  storage.set(KEY, [])
}
