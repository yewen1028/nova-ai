/* ------------------------------------------------------------------ *
 * NOVA AI — API configuration
 *
 * Two modes:
 *
 *   proxy  (default) — VITE_AI_API_URL is a relative path, so the browser
 *          posts to our own server/chatProxy.js, which holds the key.
 *          Nothing secret is bundled. This is the supported setup.
 *
 *   direct (opt-in)  — VITE_AI_API_KEY + an absolute VITE_AI_API_URL make
 *          the browser call the provider itself. Anything in
 *          `import.meta.env.VITE_*` is compiled into the JavaScript that
 *          ships to the browser and is readable by any visitor, so this
 *          is for local prototyping against a throwaway key only.
 * ------------------------------------------------------------------ */

const env = import.meta.env

/** Trim quotes/whitespace and treat obvious placeholders as "not set". */
function clean(value) {
  if (typeof value !== 'string') return ''
  const v = value.trim().replace(/^["']|["']$/g, '')
  if (!v) return ''
  if (/^(your_|YOUR_|<|xxx)/.test(v)) return ''
  return v
}

export const API_KEY = clean(env.VITE_AI_API_KEY)
export const API_URL = clean(env.VITE_AI_API_URL) || '/api/chat'

/**
 * A relative URL means we are talking to our own proxy (server/chatProxy.js),
 * which holds the provider key server-side. In that mode the browser has
 * — and needs — no key at all, so key-presence checks must not apply.
 */
export const USES_PROXY = API_URL.startsWith('/')
export const API_MODEL = clean(env.VITE_AI_MODEL) || 'claude-sonnet-4-5'

/**
 * Request shape. Most hosted LLMs speak the OpenAI chat-completions
 * format, so that is the default. Set VITE_AI_PROVIDER=anthropic for the
 * Anthropic Messages API, or `custom` if you proxy through your own
 * backend (see buildRequest / parseResponse in services/aiService.js).
 *
 *   openai    -> POST { model, messages:[{role,content}] }
 *   anthropic -> POST { model, system, messages, max_tokens }
 *   custom    -> POST { message, history }
 */
export const API_PROVIDER = (clean(env.VITE_AI_PROVIDER) || detectProvider()).toLowerCase()

function detectProvider() {
  const url = clean(env.VITE_AI_API_URL).toLowerCase()
  // Our own proxy speaks the { message, history } shape.
  if (!url || url.startsWith('/')) return 'custom'
  if (url.includes('anthropic.com')) return 'anthropic'
  if (url.includes('/chat/completions')) return 'openai'
  if (url.includes('generativelanguage.googleapis.com')) return 'gemini'
  return 'openai'
}

/** System prompt sent with every conversation. */
export const SYSTEM_PROMPT =
  'You are NOVA, a helpful, concise and thoughtful AI assistant. ' +
  'Format answers with Markdown when it aids readability. ' +
  'Be direct: skip filler openings and give the substance first.'

export const MAX_TOKENS = Number(clean(env.VITE_AI_MAX_TOKENS)) || 1024

/** How many previous turns to replay to the model. */
export const HISTORY_LIMIT = 20

/** Milliseconds before a request is aborted. */
export const REQUEST_TIMEOUT = 60_000

/**
 * True when a request can be attempted. In proxy mode the endpoint is
 * enough — the key lives on the server, and whether it is actually set
 * there is reported by the proxy as a 503 at call time.
 */
export const isConfigured = () => Boolean(API_URL && (USES_PROXY || API_KEY))

/** Human-readable reason the API is unusable, or null when it is fine. */
export function configurationIssue() {
  if (USES_PROXY) return null
  if (!API_URL && !API_KEY) return 'no-config'
  if (!API_URL) return 'no-url'
  if (!API_KEY) return 'no-key'
  return null
}
