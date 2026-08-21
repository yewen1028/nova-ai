import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Paperclip, Square, X } from 'lucide-react'
import { VoiceButton } from '../voice/VoiceButton.jsx'
import { VoiceVisualizer } from '../voice/VoiceVisualizer.jsx'
import { cn } from '../../lib/utils.js'

const MAX_ROWS_PX = 200

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isLoading,
  enterToSend,
  speech,
  voiceInputEnabled,
  onOpenVoiceMode,
}) {
  const textareaRef = useRef(null)
  const fileRef = useRef(null)
  const [attachments, setAttachments] = useState([])

  // Auto-grow the textarea up to a cap, then scroll internally.
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_ROWS_PX)}px`
  }, [value])

  const canSend = value.trim().length > 0 && !isLoading

  const submit = () => {
    if (!canSend) return
    if (speech.isListening) speech.stop()
    onSend(value.trim())
    setAttachments([])
  }

  const onKeyDown = (e) => {
    if (e.key !== 'Enter') return
    const wantsSend = enterToSend ? !e.shiftKey : e.metaKey || e.ctrlKey
    if (wantsSend) {
      e.preventDefault()
      submit()
    }
  }

  const onPickFiles = (e) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4)
    setAttachments((prev) => [...prev, ...files.map((f) => ({ name: f.name, size: f.size }))])
    e.target.value = ''
  }

  const listening = speech.isListening
  const liveText = speech.liveText

  return (
    <div className="shrink-0 px-3 sm:px-6 pb-3 sm:pb-5 pt-1">
      <div className="mx-auto w-full max-w-3xl">
        {/* voice error */}
        {speech.error && (
          <div className="mb-2 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 animate-pop">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold">{speech.error.title}</p>
              <p className="mt-0.5 text-[12px] text-fg-muted leading-relaxed">
                {speech.error.message}
              </p>
            </div>
            <button
              type="button"
              onClick={speech.dismissError}
              aria-label="Dismiss"
              className="p-1 rounded-lg text-fg-subtle hover:text-fg transition"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* listening banner */}
        {listening && (
          <div className="mb-2 flex items-center gap-3 rounded-xl border border-accent/30 bg-accent-soft px-3.5 py-2.5 animate-pop">
            <VoiceVisualizer active bars={7} height={18} />
            <p className="flex-1 min-w-0 text-[13px]">
              <span className="font-semibold text-accent">Listening…</span>{' '}
              <span className="text-fg-muted truncate">
                {liveText || 'Speak now — your words will appear in the composer.'}
              </span>
            </p>
            <button
              type="button"
              onClick={speech.stop}
              className="shrink-0 rounded-lg border border-line bg-surface-strong px-2.5 py-1 text-[11px] font-medium hover:border-line-strong transition"
            >
              Done
            </button>
          </div>
        )}

        {/* attachments */}
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachments.map((a, i) => (
              <span
                key={`${a.name}-${i}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-strong px-2.5 py-1.5 text-[11px]"
              >
                <Paperclip size={11} className="text-fg-subtle" />
                <span className="max-w-[160px] truncate">{a.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((p) => p.filter((_, j) => j !== i))}
                  aria-label={`Remove ${a.name}`}
                  className="text-fg-subtle hover:text-danger transition"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
            <span className="self-center text-[11px] text-fg-subtle">
              Attachments are a UI preview — file contents are not sent yet.
            </span>
          </div>
        )}

        {/* composer */}
        <div
          className={cn(
            'group relative flex items-end gap-1.5 rounded-3xl p-2 transition-all duration-300',
            'glass-strong border border-line shadow-[var(--shadow-lg)]',
            listening && 'ring-1 ring-accent/50',
          )}
        >
          {/* glow ring on focus */}
          <div
            className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-300 group-focus-within:opacity-60"
            style={{
              background:
                'linear-gradient(120deg, var(--accent), var(--accent-2)) border-box',
              WebkitMask:
                'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              padding: 1,
            }}
          />

          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            onChange={onPickFiles}
            aria-hidden="true"
            tabIndex={-1}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Attach files"
            aria-label="Attach files"
            className="grid place-items-center h-10 w-10 shrink-0 rounded-xl text-fg-muted hover:text-fg hover:bg-surface-strong transition active:scale-95"
          >
            <Paperclip size={18} strokeWidth={1.9} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={listening ? 'Listening…' : 'Type a message…'}
            aria-label="Message"
            className={cn(
              'flex-1 min-w-0 resize-none bg-transparent outline-none',
              'px-1.5 py-2.5 text-[15px] leading-relaxed placeholder:text-fg-subtle',
              'scroll-thin',
            )}
            style={{ maxHeight: MAX_ROWS_PX }}
          />

          <VoiceButton
            listening={listening}
            supported={speech.supported && voiceInputEnabled}
            disabled={isLoading}
            onClick={speech.toggle}
          />

          {isLoading ? (
            <button
              type="button"
              onClick={onStop}
              title="Stop generating"
              aria-label="Stop generating"
              className="grid place-items-center h-10 w-10 shrink-0 rounded-xl border border-line bg-surface-strong text-fg hover:border-line-strong transition active:scale-95"
            >
              <Square size={15} strokeWidth={2.2} className="fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              title="Send message"
              aria-label="Send message"
              className={cn(
                'grid place-items-center h-10 w-10 shrink-0 rounded-xl text-white',
                'transition-all duration-200 active:scale-95',
                'disabled:cursor-not-allowed disabled:shadow-none',
                !canSend && 'border border-line text-fg-subtle opacity-60',
                canSend && 'shadow-[0_6px_20px_-6px_var(--accent)] hover:scale-105',
              )}
              style={{
                background: canSend
                  ? 'linear-gradient(135deg, var(--accent), var(--accent-2))'
                  : 'var(--surface-strong)',
              }}
            >
              <ArrowUp size={18} strokeWidth={2.4} />
            </button>
          )}
        </div>

        <p className="mt-2 px-1 text-center text-[11px] text-fg-subtle">
          <span className="hidden sm:inline">
            {enterToSend ? 'Enter to send · Shift + Enter for a new line · ' : 'Ctrl + Enter to send · '}
          </span>
          <button
            type="button"
            onClick={onOpenVoiceMode}
            className="underline underline-offset-2 hover:text-fg-muted transition"
          >
            Voice Mode
          </button>
          <span className="hidden sm:inline"> · NOVA can make mistakes. Verify important info.</span>
        </p>
      </div>
    </div>
  )
}
