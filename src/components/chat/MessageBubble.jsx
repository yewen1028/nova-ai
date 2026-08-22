import { useState } from 'react'
import {
  Check,
  Copy,
  RefreshCw,
  SlidersHorizontal,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from 'lucide-react'
import { Markdown } from './Markdown.jsx'
import { BloubMark } from '../bloub/Bloub.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn, formatTime } from '../../lib/utils.js'

const ERROR_COPY = {
  config: {
    title: 'API key not configured',
    body: 'Add your API key to the environment variables to enable real responses.',
  },
  auth: {
    title: 'Authentication failed',
    body: 'The provider rejected the key. Check AI_API_KEY in your .env file.',
  },
  'rate-limit': {
    title: 'Rate limited',
    body: 'The provider is throttling requests. Wait a moment and try again.',
  },
  network: { title: 'Connection problem', body: 'Check your internet connection and try again.' },
  timeout: { title: 'Request timed out', body: 'The AI service took too long to respond.' },
  server: { title: 'Something went wrong', body: 'Unable to reach the AI service.' },
  parse: { title: 'Unexpected response', body: 'The reply arrived in a format Nova could not read.' },
  request: { title: 'Request rejected', body: 'The AI service could not process this request.' },
}

export function MessageBubble({
  message,
  showTimestamps,
  onRegenerate,
  onFeedback,
  onSpeak,
  isSpeaking,
  voiceOutputEnabled,
  onOpenSettings,
  isLast,
}) {
  const [copied, setCopied] = useState(false)
  const { react } = useBloub()
  const isUser = message.role === 'user'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      react('blink')
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable in insecure contexts */
    }
  }

  if (isUser) {
    return (
      <div className="group flex flex-col items-end gap-1.5 animate-rise">
        <div
          className={cn(
            'max-w-[86%] sm:max-w-[70%] rounded-xl rounded-tr-sm px-3.5 py-2.5',
            'invert-block text-[14.5px] leading-relaxed whitespace-pre-wrap break-words',
          )}
        >
          {message.content}
        </div>
        <div className="flex items-center gap-1.5 pr-0.5">
          {showTimestamps && (
            <span className="label text-fg-subtle tabular-nums">{formatTime(message.ts)}</span>
          )}
          <ActionButton icon={copied ? Check : Copy} label="Copy message" onClick={copy} />
        </div>
      </div>
    )
  }

  return (
    <div className="group flex gap-3 animate-rise">
      <BloubMark size={26} className="mt-0.5 text-ink" />

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="label">Nova</span>
          {message.mocked && <span className="label text-fg-subtle">· Demo</span>}
          {showTimestamps && (
            <span className="label text-fg-subtle tabular-nums">{formatTime(message.ts)}</span>
          )}
        </div>

        {message.error ? (
          <ErrorCard error={message.error} onRetry={onRegenerate} onOpenSettings={onOpenSettings} />
        ) : (
          <>
            <Markdown>{message.content}</Markdown>

            <div
              className={cn(
                '-ml-1.5 mt-2 flex items-center gap-0.5 transition-opacity duration-200',
                'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100',
                isLast && 'sm:opacity-100',
              )}
            >
              <ActionButton icon={copied ? Check : Copy} label="Copy" onClick={copy} />
              {isLast && (
                <ActionButton
                  icon={RefreshCw}
                  label="Regenerate"
                  onClick={() => {
                    react('burst')
                    onRegenerate()
                  }}
                />
              )}
              {voiceOutputEnabled && (
                <ActionButton
                  icon={isSpeaking ? Square : Volume2}
                  label={isSpeaking ? 'Stop' : 'Listen'}
                  text={isSpeaking ? 'Stop' : 'Listen'}
                  active={isSpeaking}
                  onClick={onSpeak}
                />
              )}
              <span className="mx-1 h-3.5 w-px bg-line" />
              <ActionButton
                icon={ThumbsUp}
                label="Good response"
                active={message.feedback === 'up'}
                onClick={() => {
                  react(message.feedback === 'up' ? 'blink' : 'happy')
                  onFeedback('up')
                }}
              />
              <ActionButton
                icon={ThumbsDown}
                label="Bad response"
                active={message.feedback === 'down'}
                onClick={() => {
                  react(message.feedback === 'down' ? 'blink' : 'sad')
                  onFeedback('down')
                }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function ActionButton({ icon: Icon, label, onClick, active, text }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      className={cn(
        'inline-flex items-center gap-1.5 rounded px-1.5 py-1.5 text-[11px] font-medium',
        'transition-colors duration-150',
        active ? 'invert-block' : 'text-fg-subtle hover:text-fg hover:bg-surface-strong',
      )}
    >
      <Icon size={13.5} strokeWidth={1.8} />
      {text && <span>{text}</span>}
    </button>
  )
}

/**
 * Failure state without colour: a hatched field and a mono label carry the
 * warning, which survives greyscale, dark mode and colour-blindness alike.
 */
function ErrorCard({ error, onRetry, onOpenSettings }) {
  const [showDetail, setShowDetail] = useState(false)
  const copy = ERROR_COPY[error.kind] ?? ERROR_COPY.server

  return (
    <div className="hatch max-w-xl rounded-lg border border-line-strong p-4">
      <p className="label">Error</p>
      <p className="mt-1.5 text-sm font-semibold">{copy.title}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">{copy.body}</p>

      {(error.detail || error.message) && (
        <>
          <button
            type="button"
            onClick={() => setShowDetail((s) => !s)}
            className="mt-2 text-[11px] font-medium text-fg-subtle underline underline-offset-2 transition-colors hover:text-fg"
          >
            {showDetail ? 'Hide details' : 'Show details'}
          </button>
          {showDetail && (
            <pre className="mt-2 max-h-40 overflow-auto scroll-thin whitespace-pre-wrap break-words rounded border border-line bg-paper p-2.5 font-mono text-[11px] text-fg-muted">
              {[error.message, error.detail].filter(Boolean).join('\n')}
            </pre>
          )}
        </>
      )}

      <div className="mt-3.5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-md bg-paper border border-line-strong px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-strong"
        >
          <RefreshCw size={13} strokeWidth={1.8} /> Retry
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 rounded-md bg-paper border border-line px-3 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:text-fg hover:border-line-strong"
        >
          <SlidersHorizontal size={13} strokeWidth={1.8} /> Settings
        </button>
      </div>
    </div>
  )
}
