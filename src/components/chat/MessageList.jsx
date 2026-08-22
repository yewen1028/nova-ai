import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { MessageBubble } from './MessageBubble.jsx'
import { TypingIndicator } from './TypingIndicator.jsx'
import { WelcomeScreen } from './WelcomeScreen.jsx'
import { Measure } from '../layout/AppShell.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn } from '../../lib/utils.js'

export function MessageList({
  messages,
  isLoading,
  settings,
  demoMode,
  onSuggestion,
  onRegenerate,
  onFeedback,
  onSpeak,
  speakingId,
  onOpenSettings,
}) {
  const scrollRef = useRef(null)
  const bottomRef = useRef(null)
  const [pinned, setPinned] = useState(true)
  const { react } = useBloub()

  // Track whether the user is reading history — if so, don't yank them down.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return undefined
    const onScroll = () => {
      setPinned(el.scrollHeight - el.scrollTop - el.clientHeight < 120)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    if (!pinned) return
    bottomRef.current?.scrollIntoView({
      behavior: messages.length > 1 ? 'smooth' : 'auto',
      block: 'end',
    })
  }, [messages, isLoading, pinned])

  const isEmpty = messages.length === 0

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scrollRef}
        className="h-full overflow-y-auto overscroll-contain scroll-thin"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
      >
        {isEmpty ? (
          <div className="flex min-h-full items-center justify-center">
            <Measure>
              <WelcomeScreen onSuggestion={onSuggestion} demoMode={demoMode} />
            </Measure>
          </div>
        ) : (
          <Measure className="flex flex-col gap-7 py-7 sm:py-9">
            {messages.map((m, i) => (
              <MessageBubble
                key={m.id}
                message={m}
                showTimestamps={settings.showTimestamps}
                voiceOutputEnabled={settings.voiceOutput}
                isSpeaking={speakingId === m.id}
                isLast={i === messages.length - 1 && !isLoading}
                onRegenerate={onRegenerate}
                onFeedback={(v) => onFeedback(m.id, v)}
                onSpeak={() => onSpeak(m)}
                onOpenSettings={onOpenSettings}
              />
            ))}
            {isLoading && <TypingIndicator />}
          </Measure>
        )}
        <div ref={bottomRef} className="h-px" />
      </div>

      <button
        type="button"
        onClick={() => {
          react('nod')
          bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
        }}
        aria-label="Scroll to latest message"
        className={cn(
          'absolute bottom-4 left-1/2 z-10 -translate-x-1/2',
          'grid h-8 w-8 place-items-center rounded-full border border-line-strong bg-paper',
          'text-fg-muted shadow-[var(--shadow-sm)] transition-all duration-200 hover:text-fg',
          pinned || isEmpty
            ? 'pointer-events-none translate-y-2 opacity-0'
            : 'translate-y-0 opacity-100',
        )}
      >
        <ArrowDown size={15} strokeWidth={1.9} />
      </button>
    </div>
  )
}
