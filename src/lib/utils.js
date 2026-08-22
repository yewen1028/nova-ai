/** Tiny className joiner — falsy values are dropped. */
export const cn = (...parts) => parts.filter(Boolean).join(' ')

/** Collision-resistant enough id for client-side records. */
export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

/** 14:05 style timestamp in the user's locale. */
export function formatTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

/** "just now" / "12m" / "3h" / "5d" — compact enough for a dense list. */
export function formatRelative(ts) {
  const diff = Date.now() - ts
  if (!Number.isFinite(diff) || diff < 60_000) return 'just now'
  const mins = Math.floor(diff / 60_000)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d`
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' })
}

/** Turn the first user message into a list-friendly conversation title. */
export function titleFromMessage(text, max = 38) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  if (!clean) return 'New chat'
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

/** localStorage helpers that never throw (private mode, quota, SSR). */
export const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : fallback
    } catch {
      return fallback
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* quota exceeded or storage disabled — non-fatal */
    }
  },
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
