/* ------------------------------------------------------------------ *
 * NOVA AI — limits shared by the browser and the server proxy
 *
 * The browser copy exists to give fast, friendly feedback. The server
 * copy is the one that actually enforces anything: a client-side limit
 * is trivially bypassed by calling the API directly, so treat the values
 * here as UX on the client and as policy on the server.
 * ------------------------------------------------------------------ */

/** Request-rate windows. `name` is surfaced in user-facing copy. */
export const RATE_WINDOWS = [
  { name: 'minute', ms: 60_000, max: 12 },
  { name: 'hour', ms: 3_600_000, max: 120 },
]

/** Minimum spacing between two sends — blocks hammering and retry loops. */
export const MIN_GAP_MS = 800

/** Longest single user message accepted, in characters. */
export const MAX_MESSAGE_CHARS = 8_000

/** Longest conversation replayed upstream (user+assistant turns). */
export const MAX_HISTORY_TURNS = 20

/** Hard cap on a decoded request body, in bytes. */
export const MAX_BODY_BYTES = 128 * 1024

/** Upstream request timeout, in milliseconds. */
export const UPSTREAM_TIMEOUT_MS = 60_000
