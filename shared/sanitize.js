/* ------------------------------------------------------------------ *
 * NOVA AI — input normalisation and secret redaction
 *
 * Runs on both sides. The browser copy keeps bad input from ever being
 * sent; the server copy re-checks everything, because a request can
 * always arrive without going through our UI.
 *
 * The character classes below are built from \u escapes on purpose:
 * pasting literal code points into a source file makes them invisible
 * to review and easy to mangle in transit.
 * ------------------------------------------------------------------ */

import { MAX_HISTORY_TURNS, MAX_MESSAGE_CHARS } from './limits.js'

// C0/C1 control characters, keeping tab and newline, which are
// meaningful inside a chat message.
const CONTROL_CHARS = new RegExp('[\\u0000-\\u0008\\u000B-\\u001F\\u007F-\\u009F]', 'g')

// Bidirectional overrides and zero-width characters. Both hide text from
// a human reader while the model still consumes it — the "invisible
// instructions" flavour of prompt injection.
const INVISIBLE_CHARS = new RegExp(
  '[\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2064\\u2066-\\u2069\\uFEFF]',
  'g',
)

/**
 * Normalise one user-authored string.
 * @returns {{text:string, truncated:boolean, stripped:boolean}}
 */
export function normalizeInput(raw, maxChars = MAX_MESSAGE_CHARS) {
  let text = typeof raw === 'string' ? raw : String(raw ?? '')

  // NFC first: composes look-alike sequences so the length cap and any
  // downstream comparison see a canonical form.
  try {
    text = text.normalize('NFC')
  } catch {
    /* engine without full ICU — the rest still applies */
  }

  const before = text
  text = text.replace(CONTROL_CHARS, '').replace(INVISIBLE_CHARS, '')
  const stripped = text !== before

  // Collapse runaway blank lines; cheap defence against padding that
  // pushes the real instruction out of a reviewer's view.
  text = text.replace(/\n{4,}/g, '\n\n\n').trim()

  const truncated = text.length > maxChars
  if (truncated) text = text.slice(0, maxChars)

  return { text, truncated, stripped }
}

/**
 * Validate and clamp a conversation history from an untrusted caller.
 * Anything malformed is dropped rather than rejected — a bad history
 * should degrade the reply, not fail the request.
 */
export function sanitizeTurns(history, limit = MAX_HISTORY_TURNS) {
  if (!Array.isArray(history)) return []
  return history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && !m.error)
    .slice(-limit)
    .map((m) => ({ role: m.role, content: normalizeInput(m.content).text }))
    .filter((m) => m.content.length > 0)
}

// Provider key shapes (Groq/OpenAI, Anthropic, Google) plus bearer
// tokens. Deliberately broad: over-redacting a log line is harmless,
// leaking a key is not.
const SECRET_PATTERNS = [
  /\bsk-ant-[A-Za-z0-9_-]{12,}/g,
  /\b(?:gsk|sk|pk|rk)[-_][A-Za-z0-9_-]{12,}/g,
  /\bAIza[A-Za-z0-9_-]{20,}/g,
  /\b[Bb]earer\s+[A-Za-z0-9._~+/=-]{12,}/g,
  /\bx-api-key["'\s:=]+[A-Za-z0-9._-]{12,}/gi,
]

/**
 * Strip anything key-shaped from text before it reaches a log, an error
 * bubble, or an HTTP response. Upstream providers sometimes echo the
 * offending credential back inside an error message.
 */
export function redactSecrets(input) {
  let text = input
  if (typeof text !== 'string') {
    try {
      text = JSON.stringify(text)
    } catch {
      return ''
    }
  }
  return SECRET_PATTERNS.reduce((acc, re) => acc.replace(re, '[redacted]'), text ?? '')
}
