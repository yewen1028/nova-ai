import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sendMessage } from '../services/aiService.js'
import { storage, titleFromMessage, uid } from '../lib/utils.js'

const KEY = 'nova.conversations'

/* Sample history so the sidebar isn't empty on a first visit. */
function seedConversations() {
  const now = Date.now()
  const make = (title, offsetMin, messages = []) => ({
    id: uid('chat'),
    title,
    createdAt: now - offsetMin * 60_000,
    updatedAt: now - offsetMin * 60_000,
    messages,
  })
  return [
    make('New chat', 0),
    make('Explain quantum computing', 40, [
      { id: uid('m'), role: 'user', content: 'Explain quantum computing', ts: now - 40 * 60_000 },
      {
        id: uid('m'),
        role: 'assistant',
        ts: now - 40 * 60_000 + 4000,
        mocked: true,
        content:
          '### Quantum computing, briefly\n\nClassical bits are `0` **or** `1`. A qubit holds a *superposition* of both.\n\n- **Superposition** — many states explored at once\n- **Entanglement** — qubits share a joint state\n- **Interference** — wrong answers cancel, right ones amplify\n\n> The hard part is keeping qubits coherent long enough to finish the computation.',
      },
    ]),
    make('Help me build a React app', 180, [
      { id: uid('m'), role: 'user', content: 'Help me build a React app', ts: now - 180 * 60_000 },
      {
        id: uid('m'),
        role: 'assistant',
        ts: now - 180 * 60_000 + 3000,
        mocked: true,
        content:
          "Start with Vite — it's the fastest path to a working dev server:\n\n```bash\nnpm create vite@latest my-app -- --template react\ncd my-app && npm install && npm run dev\n```\n\nThen add routing and a styling layer once the first screen renders.",
      },
    ]),
    make('Study notes', 1440),
    make('Travel planning', 2880),
  ]
}

function load() {
  const saved = storage.get(KEY, null)
  if (Array.isArray(saved) && saved.length) return saved
  return seedConversations()
}

export function useChat() {
  const [conversations, setConversations] = useState(load)
  // `null` means "first conversation" — resolved below so the two pieces of
  // state can never drift apart.
  const [activeId, setActiveId] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const abortRef = useRef(null)

  useEffect(() => {
    storage.set(KEY, conversations)
  }, [conversations])

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId],
  )
  const currentId = active?.id
  const messages = active?.messages ?? []

  const patchActive = useCallback(
    (fn) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === currentId ? { ...fn(c), updatedAt: Date.now() } : c)),
      )
    },
    [currentId],
  )

  /* ---------------- conversation management ---------------- */

  const newChat = useCallback(() => {
    abortRef.current?.abort()
    setIsLoading(false)
    // Reuse an existing empty chat instead of stacking duplicates.
    const empty = conversations.find((c) => c.messages.length === 0)
    if (empty) {
      setActiveId(empty.id)
      return
    }
    const chat = {
      id: uid('chat'),
      title: 'New chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    setConversations((prev) => [chat, ...prev])
    setActiveId(chat.id)
  }, [conversations])

  const selectChat = useCallback((id) => {
    abortRef.current?.abort()
    setIsLoading(false)
    setActiveId(id)
  }, [])

  const deleteChat = useCallback(
    (id) => {
      const next = conversations.filter((c) => c.id !== id)
      if (!next.length) {
        const fresh = {
          id: uid('chat'),
          title: 'New chat',
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
        setConversations([fresh])
        setActiveId(fresh.id)
        return
      }
      setConversations(next)
      if (id === currentId) setActiveId(next[0].id)
    },
    [conversations, currentId],
  )

  const renameChat = useCallback((id, title) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: title.trim() || c.title } : c)),
    )
  }, [])

  const clearAll = useCallback(() => {
    abortRef.current?.abort()
    setIsLoading(false)
    const fresh = {
      id: uid('chat'),
      title: 'New chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    setConversations([fresh])
    setActiveId(fresh.id)
  }, [])

  /* ---------------- messaging ---------------- */

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsLoading(false)
  }, [])

  /**
   * Run one assistant turn against `history`, appending the result.
   * `history` excludes the pending assistant message.
   */
  const runTurn = useCallback(
    async (prompt, history) => {
      const controller = new AbortController()
      abortRef.current = controller
      setIsLoading(true)

      try {
        const { text, mocked } = await sendMessage(prompt, history, { signal: controller.signal })
        if (controller.signal.aborted) return
        patchActive((c) => ({
          ...c,
          messages: [
            ...c.messages,
            { id: uid('m'), role: 'assistant', content: text, ts: Date.now(), mocked },
          ],
        }))
      } catch (err) {
        if (controller.signal.aborted || err?.kind === 'cancelled' || err?.message === 'cancelled') {
          return
        }
        patchActive((c) => ({
          ...c,
          messages: [
            ...c.messages,
            {
              id: uid('m'),
              role: 'assistant',
              content: '',
              ts: Date.now(),
              error: {
                kind: err?.kind || 'network',
                message: err?.message || 'Something went wrong.',
                detail: err?.detail || '',
              },
            },
          ],
        }))
      } finally {
        if (abortRef.current === controller) abortRef.current = null
        setIsLoading(false)
      }
    },
    [patchActive],
  )

  const send = useCallback(
    (text) => {
      const content = String(text ?? '').trim()
      if (!content || isLoading) return

      const userMessage = { id: uid('m'), role: 'user', content, ts: Date.now() }
      const history = messages

      patchActive((c) => ({
        ...c,
        title: c.messages.length === 0 ? titleFromMessage(content) : c.title,
        messages: [...c.messages, userMessage],
      }))

      runTurn(content, history)
    },
    [isLoading, messages, patchActive, runTurn],
  )

  /** Drop the last assistant turn and ask again from the same prompt. */
  const regenerate = useCallback(() => {
    if (isLoading) return
    const lastUserIndex = [...messages].map((m) => m.role).lastIndexOf('user')
    if (lastUserIndex === -1) return

    const prompt = messages[lastUserIndex].content
    const history = messages.slice(0, lastUserIndex)
    patchActive((c) => ({ ...c, messages: c.messages.slice(0, lastUserIndex + 1) }))
    runTurn(prompt, history)
  }, [isLoading, messages, patchActive, runTurn])

  /** Retry after an error message — removes the error bubble first. */
  const retry = useCallback(() => regenerate(), [regenerate])

  const setFeedback = useCallback(
    (messageId, value) => {
      patchActive((c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === messageId ? { ...m, feedback: m.feedback === value ? null : value } : m,
        ),
      }))
    },
    [patchActive],
  )

  useEffect(() => () => abortRef.current?.abort(), [])

  return {
    conversations,
    activeId: currentId,
    activeChat: active,
    messages,
    isLoading,
    send,
    stop,
    regenerate,
    retry,
    setFeedback,
    newChat,
    selectChat,
    deleteChat,
    renameChat,
    clearAll,
  }
}
