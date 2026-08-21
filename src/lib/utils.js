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

/** Turn the first user message into a sidebar-friendly conversation title. */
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
