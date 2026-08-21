import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { MessageBubble } from './MessageBubble.jsx'
import { TypingIndicator } from './TypingIndicator.jsx'
import { WelcomeScreen } from './WelcomeScreen.jsx'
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

  // Track whether the user is reading history — if so, don't yank them down.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return undefined
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight
      setPinned(distance < 120)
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

  const scrollToBottom = () =>
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })

  const isEmpty = messages.length === 0

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={scrollRef}
        className="h-full overflow-y-auto scroll-thin overscroll-contain"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
      >
        {isEmpty ? (
          <div className="min-h-full flex items-center justify-center">
            <WelcomeScreen onSuggestion={onSuggestion} demoMode={demoMode} />
          </div>
        ) : (
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6 sm:gap-7">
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
          </div>
        )}
        <div ref={bottomRef} className="h-px" />
      </div>

      <button
        type="button"
        onClick={scrollToBottom}
        aria-label="Scroll to latest message"
        className={cn(
          'absolute bottom-4 left-1/2 -translate-x-1/2 z-10',
          'grid place-items-center h-9 w-9 rounded-full glass-strong border border-line',
          'text-fg-muted hover:text-fg shadow-[var(--shadow-sm)]',
          'transition-all duration-300',
          pinned || isEmpty
            ? 'opacity-0 translate-y-2 pointer-events-none'
            : 'opacity-100 translate-y-0',
        )}
      >
        <ArrowDown size={16} />
      </button>
    </div>
  )
}
