# NOVA AI

A premium, dark-first AI chatbot interface built with React + Vite + Tailwind CSS v4.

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
2. **Enter your API key** — set `VITE_AI_API_KEY=sk-...`
3. **Enter your endpoint** — set `VITE_AI_API_URL=https://...`
4. **Restart the dev server** — Vite only reads `.env` at startup
5. **Test the connection** — open **Settings → API → Test API Connection**

Success shows `✓ API connection successful` with the provider, model and
round-trip time. Failure shows `✕ API connection failed` plus the HTTP status
and provider error message.

### Ready-made endpoints

| Provider | `VITE_AI_API_URL` | `VITE_AI_PROVIDER` |
| --- | --- | --- |
| Anthropic | `https://api.anthropic.com/v1/messages` | `anthropic` |
| OpenAI | `https://api.openai.com/v1/chat/completions` | `openai` |
| OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | `openai` |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent` | `gemini` |
| Ollama (local) | `http://localhost:11434/v1/chat/completions` | `openai` |
| Your own backend | `/api/chat` | `custom` |

`VITE_AI_PROVIDER` is auto-detected from the URL when omitted.

### Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_AI_API_KEY` | yes | — | Provider key |
| `VITE_AI_API_URL` | yes | — | Chat endpoint |
| `VITE_AI_PROVIDER` | no | auto | `openai` / `anthropic` / `gemini` / `custom` |
| `VITE_AI_MODEL` | no | `claude-sonnet-4-5` | Model id sent to the provider |
| `VITE_AI_MAX_TOKENS` | no | `1024` | Reply length cap |

### Using a different request shape

Everything provider-specific lives in two functions in
`src/services/aiService.js`:

- `buildRequest(message, history)` — headers + JSON body
- `parseResponse(data)` — pulls the reply text out of the payload

Add a case to each and set `VITE_AI_PROVIDER` to match.

---

## ⚠️ Security

> **Never expose production API keys in a frontend application.**
> Anything prefixed `VITE_` is compiled into the JavaScript bundle and is
> readable by every visitor. For production, point `VITE_AI_API_URL` at your own
> backend or serverless function and keep the provider key server-side.

`.env` is gitignored; only `.env.example` is tracked. No key is ever rendered in
the UI — Settings shows connection status only.

Some providers (Anthropic, OpenAI) also block browser-origin requests via CORS.
A backend proxy solves that too.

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

**Settings** — theme (dark / light / system), Enter-to-send, timestamps,
animations, voice toggles, API status + connection test, clear all data.

**Design** — animated gradient blobs, grid, floating motes and pointer parallax,
glassmorphic panels, and the NOVA orb. All motion respects
`prefers-reduced-motion` and the in-app animations toggle.

### Keyboard

| Shortcut | Action |
| --- | --- |
| `Enter` | Send (configurable) |
| `Shift` + `Enter` | New line |
| `Ctrl` / `⌘` + `K` | New chat |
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
│   ├── layout/     ChatLayout, Sidebar, TopBar, Background
│   ├── chat/       WelcomeScreen, MessageList, MessageBubble, ChatInput,
│   │               TypingIndicator, SuggestionCard, Markdown
│   ├── voice/      VoiceMode, VoiceButton, VoiceVisualizer
│   ├── settings/   SettingsModal
│   └── ui/         Orb, Modal, Controls, ErrorBoundary
├── hooks/          useChat, useSettings, useSpeechRecognition,
│                   useSpeechSynthesis, useParallax
├── services/       aiService (real API), mockService (demo mode)
├── config/         api.js — all env reading and provider detection
├── lib/            utils.js
├── App.jsx  main.jsx  index.css
```

## Scripts

```bash
npm run dev       # dev server
npm run build     # production build to dist/
npm run preview   # serve the production build
```
