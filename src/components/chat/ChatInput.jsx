import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Paperclip, Square, X } from 'lucide-react'
import { VoiceButton } from '../voice/VoiceButton.jsx'
import { VoiceVisualizer } from '../voice/VoiceVisualizer.jsx'
import { ModelSelector } from './ModelSelector.jsx'
import { Measure } from '../layout/AppShell.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn } from '../../lib/utils.js'

const MAX_HEIGHT = 200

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
  model,
  onModelChange,
}) {
  const textareaRef = useRef(null)
  const fileRef = useRef(null)
  const [attachments, setAttachments] = useState([])
  const { react } = useBloub()

  // Auto-grow up to a cap, then scroll internally.
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`
  }, [value])

  const canSend = value.trim().length > 0 && !isLoading

  const submit = () => {
    if (!canSend) return
    if (speech.isListening) speech.stop()
    react('burst')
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
    if (files.length) react('wide')
    setAttachments((prev) => [...prev, ...files.map((f) => ({ name: f.name, size: f.size }))])
    e.target.value = ''
  }

  const listening = speech.isListening

  return (
    <div className="shrink-0 border-t border-line bg-paper pb-3 pt-3 sm:pb-5">
      <Measure>
        {speech.error && (
          <div className="hatch mb-2.5 flex items-start gap-3 rounded-lg border border-line-strong px-3.5 py-2.5 animate-pop">
            <div className="min-w-0 flex-1">
              <p className="label">Microphone</p>
              <p className="mt-1 text-[12.5px] font-medium">{speech.error.title}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-fg-muted">
                {speech.error.message}
              </p>
            </div>
            <button
              type="button"
              onClick={speech.dismissError}
              aria-label="Dismiss"
              className="rounded p-1 text-fg-subtle transition-colors hover:text-fg"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {listening && (
          <div className="mb-2.5 flex items-center gap-3 rounded-lg border border-line-strong px-3.5 py-2.5 animate-pop">
            <VoiceVisualizer active bars={7} height={16} />
            <p className="min-w-0 flex-1 truncate text-[12.5px] text-fg-muted">
              <span className="label mr-2 text-fg">Listening</span>
              {speech.liveText || 'Speak now — your words land in the composer.'}
            </p>
            <button
              type="button"
              onClick={speech.stop}
              className="label shrink-0 rounded border border-line px-2 py-1 transition-colors hover:border-line-strong"
            >
              Done
            </button>
          </div>
        )}

        {attachments.length > 0 && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            {attachments.map((a, i) => (
              <span
                key={`${a.name}-${i}`}
                className="inline-flex items-center gap-1.5 rounded border border-line px-2 py-1 text-[11px]"
              >
                <Paperclip size={11} strokeWidth={1.8} className="text-fg-subtle" />
                <span className="max-w-[160px] truncate">{a.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((p) => p.filter((_, j) => j !== i))}
                  aria-label={`Remove ${a.name}`}
                  className="text-fg-subtle transition-colors hover:text-fg"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
            <span className="text-[11px] text-fg-subtle">
              Preview only — file contents are not sent yet.
            </span>
          </div>
        )}

        <div
          className={cn(
            'flex items-end gap-1 rounded-xl border bg-paper p-1.5 transition-colors duration-200',
            'focus-within:border-ink',
            listening ? 'border-ink' : 'border-line-strong',
          )}
        >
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
            className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-fg-subtle transition-colors hover:bg-surface-strong hover:text-fg"
          >
            <Paperclip size={17} strokeWidth={1.75} />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => react('wide')}
            placeholder={listening ? 'Listening…' : 'Message Nova'}
            aria-label="Message"
            className="min-w-0 flex-1 resize-none bg-transparent px-1.5 py-2 text-[14.5px] leading-relaxed outline-none scroll-thin placeholder:text-fg-subtle"
            style={{ maxHeight: MAX_HEIGHT }}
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
              onClick={() => {
                react('blink')
                onStop()
              }}
              title="Stop generating"
              aria-label="Stop generating"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line-strong transition-colors hover:bg-surface-strong"
            >
              <Square size={13} strokeWidth={2.4} className="fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              title="Send message"
              aria-label="Send message"
              className={cn(
                'grid h-9 w-9 shrink-0 place-items-center rounded-md transition-all duration-150',
                canSend
                  ? 'invert-block active:scale-[0.94] hover:opacity-85'
                  : 'cursor-not-allowed border border-line text-fg-subtle',
              )}
            >
              <ArrowUp size={17} strokeWidth={2.2} />
            </button>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <ModelSelector value={model} onChange={onModelChange} />
          <p className="label truncate text-fg-subtle">
            <span className="hidden sm:inline">
              {enterToSend ? 'Enter to send · Shift+Enter newline · ' : 'Ctrl+Enter to send · '}
            </span>
            <button
              type="button"
              onClick={onOpenVoiceMode}
              className="underline underline-offset-2 transition-colors hover:text-fg"
            >
              Voice
            </button>
          </p>
        </div>
      </Measure>
    </div>
  )
}
