/* ------------------------------------------------------------------ *
 * NOVA AI — server-side chat proxy
 *
 * Holds the provider key so it never reaches the browser bundle, and
 * enforces the limits that a client-side check cannot: an attacker who
 * skips our UI still lands here.
 *
 * Mounted as Vite middleware for `npm run dev` and `npm run preview`
 * (see vite.config.js). It is a plain (req, res, next) handler with no
 * framework dependency, so the same file can back an Express route or a
 * Node serverless function in production.
 *
 * Deliberately NOT production-complete — see README "Deploying":
 *   - the rate limiter is per-process (see shared/rateLimiter.js)
 *   - there is no authentication, so limits key off IP only
 * ------------------------------------------------------------------ */

import {
  MAX_BODY_BYTES,
  MAX_MESSAGE_CHARS,
  UPSTREAM_TIMEOUT_MS,
} from '../shared/limits.js'
import { createRateLimiter, describeLimit } from '../shared/rateLimiter.js'
import { normalizeInput, redactSecrets, sanitizeTurns } from '../shared/sanitize.js'

const SYSTEM_PROMPT =
  'You are NOVA, a helpful, concise and thoughtful AI assistant. ' +
  'Format answers with Markdown when it aids readability. ' +
  'Be direct: skip filler openings and give the substance first.'

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function send(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    // This endpoint is same-origin only; never let a response be cached
    // or embedded somewhere it could be read cross-origin.
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  })
  res.end(body)
}

const fail = (res, status, message, extra) =>
  send(res, status, { error: { message: redactSecrets(message) } }, extra)

/**
 * Read a JSON body with a hard byte cap, destroying the socket if the
 * client keeps sending past it.
 */
function readJsonBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    const onData = (chunk) => {
      size += chunk.length
      if (size > limit) {
        // Stop reading and drop what we buffered, but do NOT destroy the
        // socket here: tearing it down now would reset the connection
        // before the 413 could be written, and the caller would see an
        // opaque ECONNRESET instead of the reason. The handler closes
        // the socket once the response has flushed.
        req.off('data', onData)
        req.pause()
        chunks.length = 0
        reject(
          Object.assign(new Error('Request body too large.'), {
            status: 413,
            overflow: true,
          }),
        )
        return
      }
      chunks.push(chunk)
    }
    req.on('data', onData)
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve({})
      try {
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('not an object')
        }
        resolve(parsed)
      } catch {
        reject(Object.assign(new Error('Malformed JSON body.'), { status: 400 }))
      }
    })
    req.on('error', () => reject(Object.assign(new Error('Read error.'), { status: 400 })))
  })
}

/**
 * Identify the caller for rate-limiting purposes.
 *
 * X-Forwarded-For is honoured only when TRUST_PROXY is set, because any
 * client can forge that header — trusting it unconditionally would let
 * one caller mint unlimited identities and defeat the limiter entirely.
 */
function clientKey(req, trustProxy) {
  if (trustProxy) {
    const fwd = req.headers['x-forwarded-for']
    const first = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim()
    if (first) return first
  }
  return req.socket?.remoteAddress || 'unknown'
}

/**
 * Reject cross-site writes. The browser sends Sec-Fetch-Site on every
 * modern request; Origin is the fallback. Absent both (curl, tests) we
 * allow, since a non-browser caller carries no ambient cookies to abuse.
 */
function isSameOrigin(req, allowedOrigins) {
  const site = req.headers['sec-fetch-site']
  if (site && site !== 'same-origin' && site !== 'none') return false

  const origin = req.headers.origin
  if (!origin) return true
  if (allowedOrigins.length && allowedOrigins.includes(origin)) return true

  try {
    return new URL(origin).host === req.headers.host
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------ *
 * Upstream request shaping
 * ------------------------------------------------------------------ */

function detectProvider(url = '') {
  const u = url.toLowerCase()
  if (u.includes('anthropic.com')) return 'anthropic'
  if (u.includes('generativelanguage.googleapis.com')) return 'gemini'
  return 'openai'
}

function buildUpstream({ provider, model, apiKey, maxTokens }, message, turns) {
  const headers = { 'Content-Type': 'application/json' }
  let body

  switch (provider) {
    case 'anthropic':
      headers['x-api-key'] = apiKey
      headers['anthropic-version'] = '2023-06-01'
      body = {
        model,
        max_tokens: maxTokens,
        system: SYSTEM_PROMPT,
        messages: [...turns, { role: 'user', content: message }],
      }
      break

    case 'gemini':
      headers['x-goog-api-key'] = apiKey
      body = {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [...turns, { role: 'user', content: message }].map((t) => ({
          role: t.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: t.content }],
        })),
      }
      break

    default:
      headers.Authorization = `Bearer ${apiKey}`
      body = {
        model,
        max_tokens: maxTokens,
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

function parseUpstream(data) {
  if (!data) return ''
  if (typeof data === 'string') return data

  if (Array.isArray(data.content)) {
    return data.content
      .filter((b) => b?.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim()
  }

  const choice = data.choices?.[0]
  if (choice) {
    const c = choice.message?.content ?? choice.text
    if (typeof c === 'string' && c.trim()) return c.trim()
    if (Array.isArray(c)) return c.map((p) => p.text ?? '').join('').trim()
  }

  const gem = data.candidates?.[0]?.content?.parts
  if (Array.isArray(gem)) return gem.map((p) => p.text ?? '').join('').trim()

  return ''
}

/* ------------------------------------------------------------------ *
 * Handler factory
 * ------------------------------------------------------------------ */

/**
 * @param {Record<string,string>} env  loaded via Vite's loadEnv, or process.env
 * @returns {(req, res, next) => void} connect-style middleware
 */
export function createChatProxy(env = process.env) {
  const apiKey = (env.AI_API_KEY || env.GROQ_API_KEY || '').trim()
  const apiUrl = (
    env.AI_API_URL || 'https://api.groq.com/openai/v1/chat/completions'
  ).trim()
  const model = (env.AI_MODEL || 'openai/gpt-oss-120b').trim()
  const provider = (env.AI_PROVIDER || detectProvider(apiUrl)).toLowerCase()
  const maxTokens = Number(env.AI_MAX_TOKENS) || 2048
  const trustProxy = env.TRUST_PROXY === '1' || env.TRUST_PROXY === 'true'
  const allowedOrigins = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const limiter = createRateLimiter()

  return async function chatProxy(req, res, next) {
    if (!req.url || !req.url.split('?')[0].endsWith('/api/chat')) return next()

    if (req.method !== 'POST') {
      return fail(res, 405, 'Method not allowed.', { Allow: 'POST' })
    }
    if (!isSameOrigin(req, allowedOrigins)) {
      return fail(res, 403, 'Cross-origin requests are not allowed.')
    }
    const ctype = String(req.headers['content-type'] || '')
    if (!ctype.includes('application/json')) {
      return fail(res, 415, 'Expected Content-Type: application/json.')
    }
    if (!apiKey) {
      // Surfaced as a config error so the UI can fall back to demo mode.
      return fail(res, 503, 'Server is missing AI_API_KEY. See .env.example.')
    }

    // Rate limit before doing any real work, so a flood costs us little.
    const verdict = limiter.consume(clientKey(req, trustProxy))
    if (!verdict.ok) {
      return fail(res, 429, describeLimit(verdict.reason, verdict.retryAfterMs), {
        'Retry-After': String(Math.ceil(verdict.retryAfterMs / 1000)),
      })
    }

    let payload
    try {
      payload = await readJsonBody(req)
    } catch (err) {
      if (err.overflow) {
        // Close the connection once the 413 is on the wire — the client
        // may still be streaming a body we have stopped reading.
        res.on('finish', () => req.destroy())
        return fail(res, 413, err.message, { Connection: 'close' })
      }
      return fail(res, err.status || 400, err.message)
    }

    const { text: message, truncated } = normalizeInput(payload.message, MAX_MESSAGE_CHARS)
    if (!message) return fail(res, 400, 'A non-empty `message` is required.')
    if (truncated) {
      return fail(res, 413, `Message exceeds the ${MAX_MESSAGE_CHARS}-character limit.`)
    }
    const turns = sanitizeTurns(payload.history)

    const { headers, body } = buildUpstream(
      { provider, model, apiKey, maxTokens },
      message,
      turns,
    )

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)
    // Hang up upstream if the browser gives up first.
    req.on('aborted', () => controller.abort())

    try {
      const upstream = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      const raw = await upstream.text()
      let data
      try {
        data = raw ? JSON.parse(raw) : null
      } catch {
        data = raw
      }

      if (!upstream.ok) {
        const detail =
          (data && (data.error?.message || data.error || data.message)) || upstream.statusText
        // Pass the status through so the client picks the right state,
        // but redact: providers echo the offending key in 401 bodies.
        return fail(
          res,
          upstream.status,
          `Upstream ${upstream.status}: ${
            typeof detail === 'string' ? detail : JSON.stringify(detail)
          }`.slice(0, 300),
          upstream.headers.get('retry-after')
            ? { 'Retry-After': upstream.headers.get('retry-after') }
            : {},
        )
      }

      const reply = parseUpstream(data)
      if (!reply) return fail(res, 502, 'Upstream returned an unreadable response.')

      return send(res, 200, { reply, model, remaining: verdict.remaining })
    } catch (err) {
      if (controller.signal.aborted) {
        return fail(res, 504, 'The AI service timed out.')
      }
      // Never surface a raw Node error: it can contain the target URL
      // and, on some failure paths, request headers.
      return fail(res, 502, 'Unable to reach the AI service.')
    } finally {
      clearTimeout(timer)
    }
  }
}
