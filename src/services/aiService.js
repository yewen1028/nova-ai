/* ------------------------------------------------------------------ *
 * NOVA AI — AI service layer
 *
 * IMPORTANT:
 * Never expose production API keys in a frontend application.
 * Use a backend / serverless API proxy for production.
 *
 * Everything provider-specific lives in buildRequest() and
 * parseResponse() below — change those two functions to adapt NOVA to
 * any endpoint.
 * ------------------------------------------------------------------ */

import {
  API_KEY,
  API_MODEL,
  API_PROVIDER,
  API_URL,
  HISTORY_LIMIT,
  MAX_TOKENS,
  REQUEST_TIMEOUT,
  SYSTEM_PROMPT,
  configurationIssue,
  isConfigured,
} from '../config/api.js'
import { MAX_MESSAGE_CHARS } from '../../shared/limits.js'
import { normalizeInput, redactSecrets } from '../../shared/sanitize.js'
import { consumeRateLimit } from '../lib/clientLimiter.js'
import { mockReply } from './mockService.js'

/** Error carrying a machine-readable `kind` so the UI can pick a state. */
export class AIError extends Error {
  constructor(kind, message, detail) {
    super(message)
    this.name = 'AIError'
    this.kind = kind // 'config' | 'network' | 'auth' | 'rate-limit' | 'server' | 'timeout' | 'parse'
    this.detail = detail || ''
  }
}

/* ------------------------------------------------------------------ *
 * Request building
 * ------------------------------------------------------------------ */

function toTurns(history = []) {
  return history
    .filter((m) => m && m.content && (m.role === 'user' || m.role === 'assistant') && !m.error)
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.role, content: String(m.content) }))
}

function buildRequest(message, history) {
  const turns = toTurns(history)
  const headers = { 'Content-Type': 'application/json' }
  let body

  switch (API_PROVIDER) {
    case 'anthropic':
      headers['x-api-key'] = API_KEY
      headers['anthropic-version'] = '2023-06-01'
      // Only needed when calling api.anthropic.com straight from a browser.
      headers['anthropic-dangerous-direct-browser-access'] = 'true'
      body = {
        model: API_MODEL,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,
        messages: [...turns, { role: 'user', content: message }],
      }
      break

    case 'gemini':
      // Key travels as a header for Gemini's OpenAI-incompatible endpoint.
      headers['x-goog-api-key'] = API_KEY
      body = {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [...turns, { role: 'user', content: message }].map((t) => ({
          role: t.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: t.content }],
        })),
      }
      break

    case 'custom':
      // Shape our own proxy expects (server/chatProxy.js).
      // No Authorization header in proxy mode: the browser holds no key,
      // and sending an empty bearer would only invite confusion.
      if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`
      body = { message, history: turns }
      break

    case 'openai':
    default:
      headers.Authorization = `Bearer ${API_KEY}`
      body = {
        model: API_MODEL,
        max_tokens: MAX_TOKENS,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...turns,
          { role: 'user', content: message },
        ],
      }
      break
  }

  return { headers, body }
}

/* ------------------------------------------------------------------ *
 * Response parsing
 * ------------------------------------------------------------------ */

function parseResponse(data) {
  if (!data) return ''
  if (typeof data === 'string') return data

  // Anthropic Messages API
  if (Array.isArray(data.content)) {
    return data.content
      .filter((b) => b?.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim()
  }

  // OpenAI chat completions
  const choice = data.choices?.[0]
  if (choice) {
    const c = choice.message?.content ?? choice.text
    if (typeof c === 'string') return c.trim()
    if (Array.isArray(c)) return c.map((p) => p.text ?? '').join('').trim()
  }

  // Google Gemini
  const gem = data.candidates?.[0]?.content?.parts
  if (Array.isArray(gem)) return gem.map((p) => p.text ?? '').join('').trim()

  // Common single-field shapes from custom backends
  for (const key of ['reply', 'response', 'message', 'output', 'text', 'answer', 'result']) {
    const v = data[key]
    if (typeof v === 'string' && v.trim()) return v.trim()
    if (v && typeof v.content === 'string') return v.content.trim()
  }

  return ''
}

/* ------------------------------------------------------------------ *
 * Transport
 * ------------------------------------------------------------------ */

function errorKindFromStatus(status) {
  if (status === 401 || status === 403) return 'auth'
  if (status === 429) return 'rate-limit'
  if (status >= 500) return 'server'
  return 'request'
}

async function callApi(message, history, { signal } = {}) {
  const { headers, body } = buildRequest(message, history)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort('timeout'), REQUEST_TIMEOUT)
  const onAbort = () => controller.abort('cancelled')
  signal?.addEventListener('abort', onAbort, { once: true })

  let res
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (err) {
    if (controller.signal.aborted && signal?.aborted) {
      throw new AIError('cancelled', 'Request cancelled.')
    }
    if (controller.signal.aborted) {
      throw new AIError('timeout', 'The request timed out.', `No response within ${REQUEST_TIMEOUT / 1000}s.`)
    }
    throw new AIError(
      'network',
      'Unable to reach the AI service.',
      `${err?.message || err}. Check the endpoint URL, your connection, and CORS on the provider.`,
    )
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }

  const raw = await res.text()
  let data = null
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    data = raw
  }

  if (!res.ok) {
    const detail =
      (data && (data.error?.message || data.error || data.message)) ||
      (typeof data === 'string' ? data.slice(0, 300) : '') ||
      res.statusText

    // Rate limits get their own message: the fix is to wait, not retry.
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after'))
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? ` Try again in ${retryAfter}s.` : ''
      throw new AIError(
        'rate-limit',
        'Rate limit reached.',
        `${redactSecrets(String(detail))}${wait}`.trim(),
      )
    }

    throw new AIError(
      errorKindFromStatus(res.status),
      `AI service returned ${res.status}.`,
      // Providers echo the offending credential in some 401 bodies.
      redactSecrets(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 300),
    )
  }

  const text = parseResponse(data)
  if (!text) {
    throw new AIError(
      'parse',
      'The response could not be read.',
      `Unrecognised payload shape. Adapt parseResponse() in src/services/aiService.js. Received: ${redactSecrets(
        JSON.stringify(data),
      ).slice(0, 300)}`,
    )
  }
  return text
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

/**
 * Send a message to the configured AI provider.
 *
 * @param {string} message                  the user's latest message
 * @param {Array<{role,content}>} conversationHistory previous turns
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<{text: string, mocked: boolean}>}
 */
export async function sendMessage(message, conversationHistory = [], options = {}) {
  // 1. Validate before anything else — a bad message never leaves here.
  const { text: clean, truncated } = normalizeInput(message, MAX_MESSAGE_CHARS)
  if (!clean) throw new AIError('input', 'Message is empty.', 'Nothing to send.')
  if (truncated) {
    throw new AIError(
      'input',
      'Message is too long.',
      `Limit is ${MAX_MESSAGE_CHARS.toLocaleString()} characters. Trim it and try again.`,
    )
  }

  // 2. Spend rate-limit budget. Mock replies are exempt: they cost
  //    nothing and throttling demo mode would just look broken.
  if (isConfigured()) {
    const verdict = consumeRateLimit()
    if (!verdict.ok) {
      throw new AIError('rate-limit', 'Rate limit reached.', verdict.message)
    }
  }

  message = clean

  if (!isConfigured()) {
    // Demo / fallback mode — the UI stays fully usable without a key.
    const text = await mockReply(message, conversationHistory, options.signal)
    return { text, mocked: true }
  }
  const text = await callApi(message, conversationHistory, options)
  return { text, mocked: false }
}

/**
 * Fire a tiny request to verify the endpoint + key actually work.
 * @returns {Promise<{ok: boolean, message: string, detail?: string, mocked?: boolean}>}
 */
export async function testConnection() {
  const issue = configurationIssue()
  if (issue) {
    const detail = {
      // Direct mode only — in proxy mode configurationIssue() returns null
      // and a missing server key surfaces as a 503 from /api/chat instead.
      'no-config': 'Neither VITE_AI_API_KEY nor VITE_AI_API_URL is set in your .env file.',
      'no-url': 'VITE_AI_API_URL is missing from your .env file.',
      'no-key': 'VITE_AI_API_KEY is missing from your .env file.',
    }[issue]
    return {
      ok: false,
      mocked: true,
      message: 'API not configured',
      detail: `${detail} NOVA is running in demo mode with mock responses.`,
    }
  }

  const started = performance.now()
  try {
    const text = await callApi('Reply with the single word: pong.', [])
    const ms = Math.round(performance.now() - started)
    return {
      ok: true,
      message: 'API connection successful',
      detail: `${API_PROVIDER} · ${API_MODEL} · responded in ${ms}ms · "${text.slice(0, 60)}"`,
    }
  } catch (err) {
    return {
      ok: false,
      message: 'API connection failed',
      detail: `${err.message}${err.detail ? ` — ${err.detail}` : ''}`,
    }
  }
}

export { isConfigured }
