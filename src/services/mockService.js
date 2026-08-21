/* ------------------------------------------------------------------ *
 * Demo / fallback mode
 *
 * Used only when no API key + endpoint are configured, so the interface
 * stays fully explorable before the real provider is wired up.
 * Every reply is tagged as mocked in the UI.
 * ------------------------------------------------------------------ */

const NOTE = '\n\n---\n\n*Demo mode — this is a mock response. Add `VITE_AI_API_KEY` and `VITE_AI_API_URL` to `.env` to get real answers.*'

const CANNED = [
  {
    match: /^(hi|hey|hello|yo|good (morning|evening|afternoon))\b/i,
    reply: () =>
      "Hello! I'm **NOVA AI**. The API isn't configured yet, but the chatbot interface is working correctly.\n\nTry a suggestion card, the microphone button, or open **Voice Mode** to see the full experience.",
  },
  {
    match: /neural network|deep learning|machine learning/i,
    reply: () =>
      `### How neural networks work\n\nA neural network is a stack of simple functions that learn by adjusting numbers called **weights**.\n\n1. **Input layer** — raw data becomes a vector of numbers.\n2. **Hidden layers** — each neuron computes \`activation(w · x + b)\`.\n3. **Output layer** — produces a prediction.\n4. **Backpropagation** — the error is pushed backwards and weights nudged down the gradient.\n\n| Component | Role |\n| --- | --- |\n| Weights | Learned strength of each connection |\n| Bias | Shifts the activation threshold |\n| Activation | Adds non-linearity (ReLU, GELU) |\n\n\`\`\`python\nimport torch.nn as nn\n\nmodel = nn.Sequential(\n    nn.Linear(784, 256),\n    nn.ReLU(),\n    nn.Linear(256, 10),\n)\n\`\`\`\n\nThe magic is entirely in step 4: repeat it a few million times and the weights encode structure nobody wrote down.`,
  },
  {
    match: /quantum/i,
    reply: () =>
      `### Quantum computing in one minute\n\nClassical bits are \`0\` **or** \`1\`. Qubits hold a *superposition* of both, described by amplitudes.\n\n- **Superposition** — explore many states at once\n- **Entanglement** — qubits share a joint state, correlated beyond classical limits\n- **Interference** — algorithms amplify correct answers and cancel wrong ones\n\n> The trick isn't "trying everything at once" — it's arranging interference so the right answer is the one left standing.\n\nUseful today for: chemistry simulation, optimisation research, and cryptography threat modelling.`,
  },
  {
    match: /react|component|frontend|login page/i,
    reply: () =>
      `Here's a compact React login form with controlled inputs:\n\n\`\`\`jsx\nimport { useState } from 'react'\n\nexport function LoginForm({ onSubmit }) {\n  const [form, setForm] = useState({ email: '', password: '' })\n  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))\n\n  return (\n    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form) }}>\n      <input type=\"email\" value={form.email} onChange={update('email')} required />\n      <input type=\"password\" value={form.password} onChange={update('password')} required />\n      <button disabled={!form.email || !form.password}>Sign in</button>\n    </form>\n  )\n}\n\`\`\`\n\n**Next steps**\n\n- Move validation into a \`useForm\` hook\n- Add \`aria-invalid\` and inline error text\n- Never store the raw password — send it once over HTTPS and keep a session token`,
  },
  {
    match: /proposal|write|essay|draft|email/i,
    reply: () =>
      `### Project proposal — skeleton\n\n**1. Problem**\nOne paragraph. What hurts today, and for whom.\n\n**2. Proposed solution**\nWhat you'll build, in plain language. Avoid implementation detail here.\n\n**3. Scope**\n- *In scope:* the three things you will absolutely ship\n- *Out of scope:* what you're explicitly not doing\n\n**4. Timeline**\n\n| Phase | Duration | Output |\n| --- | --- | --- |\n| Discovery | 1 week | Requirements doc |\n| Build | 4 weeks | Working beta |\n| Launch | 1 week | Public release |\n\n**5. Success metrics**\nPick two numbers you'd be happy to be judged on.\n\nTell me your topic and I'll fill this in properly.`,
  },
  {
    match: /idea|brainstorm|project/i,
    reply: () =>
      `### Five AI project ideas\n\n1. **Voice-first meeting recorder** — transcribe, diarise, and auto-extract action items.\n2. **Codebase archaeologist** — answer "why does this function exist?" from git history.\n3. **Adaptive study companion** — spaced repetition that rewrites cards you keep failing.\n4. **Personal RAG inbox** — semantic search across your own email, notes and bookmarks.\n5. **Design critique bot** — screenshot in, contrast/spacing/hierarchy issues out.\n\n*Pick one and I'll break it into a two-week build plan.*`,
  },
  {
    match: /travel|trip|itinerary/i,
    reply: () =>
      `### Trip planning checklist\n\n- **Anchor first** — book the one thing that's hard to move (flight or a key reservation).\n- **Two-per-day rule** — at most two scheduled activities daily; the rest is wandering.\n- **Cluster geographically** — group each day by neighbourhood, not by interest.\n- **Buffer day** — leave the last day unplanned for whatever you discovered.\n\nWhere are you thinking of going?`,
  },
]

const GENERIC = [
  (m) =>
    `You asked about **"${m}"**.\n\nI'd normally answer this with a live model, but no API endpoint is configured yet, so here's a placeholder while you evaluate the interface.\n\n- Markdown rendering ✓\n- Message actions (copy, regenerate, like) ✓\n- Voice input and voice playback ✓`,
  (m) =>
    `### On "${m}"\n\nThree angles worth considering:\n\n1. **The obvious one** — what most people would try first, and why it usually works.\n2. **The constraint** — the thing that quietly determines the answer.\n3. **The alternative** — what you'd do if the first approach were unavailable.\n\nConnect a real API key to get an actual answer.`,
  (m) =>
    `Good question — *"${m}"*.\n\n> Running in demo mode, so this response is generated locally rather than by a language model.\n\nThe rest of NOVA is fully functional: try \`Shift + Enter\` for a new line, the 🎤 button for speech-to-text, or **Voice Mode** in the top bar.`,
]

const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t)
        reject(new Error('cancelled'))
      },
      { once: true },
    )
  })

export async function mockReply(message, history = [], signal) {
  // A short, believable "thinking" pause that scales with message length.
  await sleep(500 + Math.min(1200, message.length * 12), signal)

  const hit = CANNED.find((c) => c.match.test(message.trim()))
  if (hit) return hit.reply(message) + NOTE

  const pick = GENERIC[history.length % GENERIC.length]
  return pick(message.length > 80 ? `${message.slice(0, 77)}…` : message) + NOTE
}
