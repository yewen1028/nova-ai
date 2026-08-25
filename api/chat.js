/* ------------------------------------------------------------------ *
 * NOVA AI — /api/chat as a Node serverless function
 *
 * server/chatProxy.js is mounted as Vite middleware for `npm run dev`
 * and `npm run preview` (see vite.config.js). Those middlewares do not
 * exist in a static production build, so on a host like Vercel the
 * browser's POST to /api/chat hit the platform 404 page instead — which
 * the client reported as "AI service returned 404".
 *
 * This file gives the same handler a home in production. Any host that
 * runs `api/*.js` as a Node function picks it up automatically.
 * ------------------------------------------------------------------ */

import { Readable } from 'node:stream'
import { createChatProxy } from '../server/chatProxy.js'

/**
 * X-Forwarded-For is overwritten by the platform edge before a request
 * reaches the function, so it is the only usable caller identity here:
 * req.socket.remoteAddress is the proxy, which would put every visitor
 * in one shared rate-limit bucket. An explicit TRUST_PROXY still wins.
 */
const env = {
  ...process.env,
  TRUST_PROXY: process.env.TRUST_PROXY ?? '1',
}

const chatProxy = createChatProxy(env)

/**
 * Serverless runtimes parse the JSON body and hand it over as `req.body`,
 * leaving the stream drained. chatProxy reads the raw stream itself (it
 * enforces a byte cap while reading), so replay the parsed body as a
 * stream and let everything else fall through to the real request.
 */
function withReplayedBody(req) {
  if (req.body === undefined || req.body === null) return req

  const raw = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body), 'utf8')
  const stream = Readable.from([raw])

  const fromStream = new Set([
    'on',
    'once',
    'off',
    'removeListener',
    'read',
    'pause',
    'resume',
    'pipe',
    'destroy',
  ])

  return new Proxy(req, {
    get(target, prop, receiver) {
      const source = fromStream.has(prop) ? stream : target
      const value = Reflect.get(source, prop, source)
      return typeof value === 'function' ? value.bind(source) : value
    },
  })
}

export default function handler(req, res) {
  // chatProxy calls next() for anything that is not POST-able /api/chat.
  // Nothing is mounted behind it here, so that is a 404.
  const next = () => {
    res.statusCode = 404
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: { message: 'Not found.' } }))
  }

  return chatProxy(withReplayedBody(req), res, next)
}
