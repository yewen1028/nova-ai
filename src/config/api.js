/* ------------------------------------------------------------------ *
 * NOVA AI — API configuration
 *
 * IMPORTANT:
 * Never expose production API keys in a frontend application.
 * Anything in `import.meta.env.VITE_*` is bundled into the JavaScript
 * that ships to the browser and can be read by any visitor.
 * Use a backend / serverless API proxy for production: point
 * VITE_AI_API_URL at your own endpoint (e.g. /api/chat) and keep the
 * provider key on the server.
 *
 * For local prototyping the env placeholders below are fine.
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
export const API_URL = clean(env.VITE_AI_API_URL)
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

/** True when both a key and an endpoint are present. */
export const isConfigured = () => Boolean(API_KEY && API_URL)

/** Human-readable reason the API is unusable, or null when it is fine. */
export function configurationIssue() {
  if (!API_URL && !API_KEY) return 'no-config'
  if (!API_URL) return 'no-url'
  if (!API_KEY) return 'no-key'
  return null
}
