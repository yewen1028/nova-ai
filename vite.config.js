import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createChatProxy } from './server/chatProxy.js'

/**
 * Mounts the key-holding chat proxy on /api/chat for `vite dev` and
 * `vite preview`. Env is loaded with an empty prefix so the handler can
 * read AI_API_KEY — which, lacking the VITE_ prefix, is never exposed to
 * client code.
 */
function chatProxyPlugin(env) {
  // Block body on purpose: `.use()` returns the connect app, and Vite
  // treats a value returned from these hooks as a post-hook to invoke.
  const mount = (server) => {
    server.middlewares.use(createChatProxy(env))
  }
  return {
    name: 'nova-chat-proxy',
    configureServer: mount,
    configurePreviewServer: mount,
  }
}

/**
 * Content-Security-Policy, injected at build time only.
 *
 * Dev is excluded because Vite's HMR client and the React Fast Refresh
 * preamble are inline scripts; a strict script-src would break them and
 * the usual workaround ('unsafe-inline') would defeat the policy in the
 * build that actually ships.
 */
function cspPlugin() {
  const policy = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob:",
    // Tailwind and inline style attributes need unsafe-inline; it does
    // not grant script execution.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    // Same-origin only: the browser talks to /api/chat, never to the
    // provider. Add the provider origin here if you revert to direct
    // browser calls.
    "connect-src 'self'",
    "script-src 'self'",
  ].join('; ')

  return {
    name: 'nova-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return {
        html,
        tags: [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
            injectTo: 'head-prepend',
          },
        ],
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  // '' prefix => load unprefixed vars too (AI_API_KEY and friends).
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss(), chatProxyPlugin(env), cspPlugin()],
    server: {
      port: 5173,
      open: false,
    },
  }
})
