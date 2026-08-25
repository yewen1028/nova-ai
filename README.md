# NOVA AI

A monochrome AI chatbot interface built with React + Vite + Tailwind CSS v4, fronted
by **bloub** — an animated SVG mascot that reacts to every action in the app.

Text chat, speech-to-text input, spoken replies, a full-screen voice mode, a
built-in API connection tester, and a demo mode that keeps the whole UI usable
before any key is configured.

---

## Quick start

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173.

Without a key NOVA starts in **demo mode**: every reply is generated locally and
tagged `Demo` in the UI, so you can evaluate the interface immediately.

---

## Connecting a real API

1. **Copy the template** — `cp .env.example .env`
2. **Enter your API key** — set `AI_API_KEY=gsk_...` (no `VITE_` prefix — see below)
3. **Enter your endpoint** — set `AI_API_URL=https://...`
4. **Restart the dev server** — Vite only reads `.env` at startup
5. **Test the connection** — open **Settings → API → Test API Connection**

The browser posts to `/api/chat`, which is served by `server/chatProxy.js` and
holds the key. **The key is never sent to the browser**, so the omitted `VITE_`
prefix in step 2 is deliberate, not a typo.

Success shows `✓ API connection successful` with the provider, model and
round-trip time. Failure shows `✕ API connection failed` plus the HTTP status
and provider error message.

### Ready-made endpoints

| Provider | `AI_API_URL` | `AI_PROVIDER` |
| --- | --- | --- |
| Anthropic | `https://api.anthropic.com/v1/messages` | `anthropic` |
| OpenAI | `https://api.openai.com/v1/chat/completions` | `openai` |
| OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | `openai` |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent` | `gemini` |
| Ollama (local) | `http://localhost:11434/v1/chat/completions` | `openai` |

The bundled proxy is the default and needs no entry here — it reads `AI_API_URL`
and talks to any of the above on the browser's behalf.

`AI_PROVIDER` is auto-detected from the URL when omitted.

### Environment variables

Server-side only — **never** reach the browser:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `AI_API_KEY` | yes | — | Provider key |
| `AI_API_URL` | no | Groq chat completions | Upstream chat endpoint |
| `AI_PROVIDER` | no | auto | `openai` / `anthropic` / `gemini` |
| `AI_MODEL` | no | `openai/gpt-oss-120b` | Model id sent to the provider |
| `AI_MAX_TOKENS` | no | `2048` | Reply length cap |
| `TRUST_PROXY` | no | `0` | Honour `X-Forwarded-For` for rate-limit identity |
| `ALLOWED_ORIGINS` | no | — | Extra origins allowed to POST `/api/chat` |

Browser-visible — must contain no secrets:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_AI_API_URL` | no | `/api/chat` | Where the UI sends chat requests |

> `AI_MAX_TOKENS` is a shared budget on reasoning models (gpt-oss, o-series):
> reasoning tokens count against it, and exhausting it returns empty content.
> Leave headroom.

### Using a different request shape

Provider-specific shaping lives in `server/chatProxy.js`:

- `buildUpstream(config, message, turns)` — headers + JSON body
- `parseUpstream(data)` — pulls the reply text out of the payload

Add a case to each and set `AI_PROVIDER` to match. (`src/services/aiService.js`
has equivalent functions used only in direct mode, when the browser calls a
provider without the proxy.)

---

## Security

### Where the key lives

Anything prefixed `VITE_` is compiled into the JavaScript bundle and is readable
by every visitor. The provider key is therefore **not** prefixed: it is read by
`server/chatProxy.js`, mounted at `/api/chat` by Vite in dev and preview. The
browser holds no credential, which also sidesteps the CORS restrictions that
Anthropic and OpenAI apply to browser-origin requests.

`.env` is gitignored; only `.env.example` is tracked. No key is ever rendered in
the UI — Settings shows connection status only.

### Rate limiting

Defaults live in `shared/limits.js`: **12 requests/minute**, **120/hour**, and a
**800 ms** minimum gap between sends.

The limit is enforced in two places, and only one of them counts:

| Layer | File | Purpose |
| --- | --- | --- |
| Server | `server/chatProxy.js` | **The actual control.** Keyed by IP, checked before any work |
| Browser | `src/lib/clientLimiter.js` | UX only — instant feedback, stops runaway retry loops |

> The browser limit is **not** a security boundary — anyone can bypass it with
> devtools. It exists so users get an immediate message instead of a round-trip
> 429. Never treat it as protection.

Client-side counters persist to `localStorage`, so a refresh does not hand out a
fresh budget. Exceeding a limit returns `429` with a `Retry-After` header.

### What the proxy enforces

Every request to `/api/chat` is checked, in this order — rate limit first, so a
flood is cheap to reject:

| Check | Response |
| --- | --- |
| Non-POST method | `405` |
| Cross-origin (`Sec-Fetch-Site` / `Origin`) | `403` |
| Wrong `Content-Type` | `415` |
| Rate limit exceeded | `429` + `Retry-After` |
| Body over 128 KB | `413` |
| Malformed JSON | `400` |
| Empty message | `400` |
| Message over 8,000 chars | `413` |
| Upstream timeout (60 s) | `504` |

Input is normalised by `shared/sanitize.js` before it reaches the model: control
characters, zero-width characters and bidirectional overrides are stripped —
these hide text from a human reader while the model still consumes it. History is
clamped to 20 turns and to the `user`/`assistant` roles, so a caller cannot
inject a forged `system` turn.

Provider errors are passed through `redactSecrets()`, because some providers echo
the offending credential back in a `401` body.

### Browser hardening

- **CSP** — injected at build time (`vite.config.js`), including
  `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'` and
  `connect-src 'self'`. Dev is excluded because Vite's HMR client needs inline
  scripts; allowing `'unsafe-inline'` would defeat the policy in the build that
  actually ships. The theme bootstrap lives in `public/theme-boot.js` rather than
  inline so the policy needs no script exceptions.
- **Link safety** — model output is untrusted. `react-markdown` escapes raw HTML,
  but link targets are still attacker-controlled, so `Markdown.jsx` renders
  anything outside `https`/`http`/`mailto`/`tel` as inert text and marks external
  links `noopener noreferrer nofollow ugc`.

### Deploying

`server/chatProxy.js` is a plain `(req, res, next)` handler with no framework
dependency. Vite mounts it at `/api/chat` for `dev` and `preview` only, so a
static production build has no such endpoint — the browser's POST lands on the
host's 404 page and the UI reports "AI service returned 404". `api/chat.js`
wraps the same handler as a Node serverless function, which Vercel (and any host
that runs `api/*.js`) picks up automatically; `vercel.json` sets the build
output, a 60s function budget matching `UPSTREAM_TIMEOUT_MS`, and an SPA rewrite
that leaves `/api/*` alone. Set `AI_API_KEY`, `AI_API_URL` and `AI_MODEL` as
environment variables on the host — without the key the endpoint answers 503 and
the UI falls back to demo mode.

Mounting it in Express instead works the same way. Two things must change first:

1. **The rate limiter is per-process** (in-memory `Map`). Behind more than one
   replica the effective limit multiplies by the number of instances. Back it
   with Redis or your platform's rate-limit primitive.
2. **There is no authentication**, so limits key off IP alone. Shared NATs share a
   budget; a rotating-IP caller gets a fresh one. Add per-user identity if the
   endpoint is public.

Set `TRUST_PROXY=1` **only** behind a proxy that overwrites `X-Forwarded-For`.
Otherwise clients forge the header and mint unlimited identities, defeating the
limiter entirely. `api/chat.js` defaults it to `1`, because behind a serverless
edge `req.socket.remoteAddress` is the proxy and every visitor would otherwise
share a single rate-limit bucket.

---

## Features

**Chat** — Markdown rendering (headings, lists, tables, links, fenced code with
per-block copy), streaming-style typing indicator, stop generation, regenerate,
copy, like/dislike, per-conversation history in `localStorage`.

**Voice input** — Web Speech API with live interim transcript, animated
listening state, and dictation appended to whatever you have already typed. Falls
back to a disabled, explained button where unsupported.

**Voice output** — `SpeechSynthesis` **Listen / Stop** on every reply, with
Markdown stripped before speaking. Optional auto-play.

**Voice Mode** — full-screen assistant: listen → transcribe → send → speak the
reply → listen again, with mute and end controls.

**History** — there is no sidebar. Conversations live in a searchable sheet
(`Ctrl`/`⌘` + `J`), so the chat keeps the full width of the reading measure.

**Settings** — theme (light / dark / system), Enter-to-send, timestamps,
animations, voice toggles, API status + connection test, clear all data. The
mascot's mood vocabulary is pokeable from the same panel.

**Design** — exactly two colours: paper and ink. Every other value is a
`color-mix` of the two, so inverting the theme is one swap and no hue can drift
in. Emphasis comes from weight, scale and inversion; warnings come from a
diagonal hatch and a mono label rather than red. All motion respects
`prefers-reduced-motion` and the in-app animations toggle.

### The mascot

`src/components/bloub/` is a small, library-free animation runtime, inspired by
[bloub](https://bloub.vercel.app/):

- `shapes.js` — silhouettes as 48 polar samples, so any two cross-fade by
  lerping the arrays (circle, squircle, egg, hexagon, triangle, pebble, droplet).
- `poses.js` — 15 states. Six resting (`idle`, `attentive`, `thinking`,
  `listening`, `speaking`, `sleep`) and nine one-shot reactions (`happy`, `sad`,
  `wink`, `blink`, `wide`, `nod`, `alert`, `greet`, `burst`).
- `engine.js` — one shared `requestAnimationFrame` clock and one shared pointer
  listener for every mounted mascot, pose interpolation, and the Catmull-Rom
  path builder.
- `BloubContext.jsx` — `setBase` describes what the app is doing; `react` fires
  a one-shot on top of it. Any control anywhere can make the mascot respond
  without owning its state. It also nods off after 45s idle.

Frames are written straight to the SVG nodes, so `state` is the only prop that
causes a React render.

### Keyboard

| Shortcut | Action |
| --- | --- |
| `Enter` | Send (configurable) |
| `Shift` + `Enter` | New line |
| `Ctrl` / `⌘` + `K` | New chat |
| `Ctrl` / `⌘` + `J` | Toggle history |
| `Ctrl` / `⌘` + `/` | Toggle settings |
| `Esc` | Close modal / voice mode |

### Browser support

Voice **input** needs Chrome, Edge or Safari — Firefox has no
`SpeechRecognition` and the button is disabled with an explanation. Voice
**output** works in all modern browsers. Text chat works everywhere.

---

## Project structure

```
src/
├── components/
│   ├── bloub/      Bloub (rig + static mark), BloubContext, engine,
│   │               poses, shapes
│   ├── layout/     AppShell, Measure, HeaderBar
│   ├── chat/       WelcomeScreen, MessageList, MessageBubble, ChatInput,
│   │               HistorySheet, ModelSelector, TypingIndicator,
│   │               SuggestionCard, Markdown
│   ├── voice/      VoiceMode, VoiceButton, VoiceVisualizer
│   ├── settings/   SettingsModal
│   └── ui/         Modal, Controls, ErrorBoundary
├── hooks/          useChat, useSettings, useSpeechRecognition,
│                   useSpeechSynthesis
├── services/       aiService (real API), mockService (demo mode)
├── config/         api.js — all env reading and provider detection
├── lib/            utils.js, clientLimiter.js (UX-only rate limit)
├── App.jsx  main.jsx  index.css

server/
└── chatProxy.js    key-holding /api/chat handler — rate limit, origin
                    check, body caps, upstream call. The security boundary.

shared/             imported by BOTH browser and server
├── limits.js       rate limits and size caps, single source of truth
├── rateLimiter.js  sliding-window limiter
└── sanitize.js     input normalisation + secret redaction

public/
└── theme-boot.js   pre-paint theme, external so CSP needs no inline script
```

## Scripts

```bash
npm run dev       # dev server
npm run build     # production build to dist/
npm run preview   # serve the production build
```
