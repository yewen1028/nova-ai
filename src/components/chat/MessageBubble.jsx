import { useState } from 'react'
import {
  AlertTriangle,
  Check,
  Copy,
  RefreshCw,
  Settings,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from 'lucide-react'
import { Markdown } from './Markdown.jsx'
import { OrbMark } from '../ui/Orb.jsx'
import { cn, formatTime } from '../../lib/utils.js'

const ERROR_COPY = {
  config: {
    title: 'API key not configured',
    body: 'Add your API key to the environment variables to enable AI responses.',
  },
  auth: {
    title: 'Authentication failed',
    body: 'The API rejected your key. Check VITE_AI_API_KEY in your .env file.',
  },
  'rate-limit': {
    title: 'Rate limited',
    body: 'The provider is throttling requests. Wait a moment and try again.',
  },
  network: {
    title: 'Connection problem',
    body: 'Please check your internet connection and try again.',
  },
  timeout: {
    title: 'Request timed out',
    body: 'The AI service took too long to respond.',
  },
  server: {
    title: 'Something went wrong',
    body: 'Unable to connect to the AI service.',
  },
  parse: {
    title: 'Unexpected response',
    body: 'The reply arrived in a format NOVA could not read.',
  },
  request: {
    title: 'Request rejected',
    body: 'The AI service could not process this request.',
  },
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
  const isUser = message.role === 'user'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }

  if (isUser) {
    return (
      <div className="group flex flex-col items-end gap-1.5 animate-rise">
        <div
          className={cn(
            'max-w-[88%] sm:max-w-[72%] rounded-3xl rounded-tr-lg px-4 py-3',
            'text-[15px] leading-relaxed whitespace-pre-wrap break-words',
            'border border-line-strong text-fg',
            'shadow-[var(--shadow-sm)]',
          )}
          style={{
            background:
              'linear-gradient(135deg, color-mix(in srgb, var(--accent) 22%, transparent), color-mix(in srgb, var(--accent-2) 12%, transparent))',
          }}
        >
          {message.content}
        </div>
        <div className="flex items-center gap-2 pr-1">
          {showTimestamps && (
            <span className="text-[11px] text-fg-subtle tabular-nums">
              {formatTime(message.ts)}
            </span>
          )}
          <ActionButton
            icon={copied ? Check : Copy}
            label="Copy message"
            onClick={copy}
            done={copied}
            alwaysVisible={false}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="group flex gap-3 animate-rise">
      <div className="shrink-0 pt-0.5">
        <OrbMark size={30} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[13px] font-semibold tracking-tight">NOVA</span>
          {message.mocked && (
            <span className="rounded-full border border-line bg-surface-strong px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
              Demo
            </span>
          )}
          {showTimestamps && (
            <span className="text-[11px] text-fg-subtle tabular-nums">
              {formatTime(message.ts)}
            </span>
          )}
        </div>

        {message.error ? (
          <ErrorCard
            error={message.error}
            onRetry={onRegenerate}
            onOpenSettings={onOpenSettings}
          />
        ) : (
          <>
            <Markdown>{message.content}</Markdown>

            <div
              className={cn(
                'flex items-center gap-0.5 mt-2 -ml-1.5',
                'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100',
                isLast && 'sm:opacity-100',
                'transition-opacity duration-200',
              )}
            >
              <ActionButton
                icon={copied ? Check : Copy}
                label="Copy"
                onClick={copy}
                done={copied}
              />
              {isLast && (
                <ActionButton icon={RefreshCw} label="Regenerate" onClick={onRegenerate} />
              )}
              {voiceOutputEnabled && (
                <ActionButton
                  icon={isSpeaking ? Square : Volume2}
                  label={isSpeaking ? 'Stop' : 'Listen'}
                  onClick={onSpeak}
                  active={isSpeaking}
                  text={isSpeaking ? 'Stop' : 'Listen'}
                />
              )}
              <span className="mx-1 h-4 w-px bg-line" />
              <ActionButton
                icon={ThumbsUp}
                label="Good response"
                onClick={() => onFeedback('up')}
                active={message.feedback === 'up'}
              />
              <ActionButton
                icon={ThumbsDown}
                label="Bad response"
                onClick={() => onFeedback('down')}
                active={message.feedback === 'down'}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function ActionButton({ icon: Icon, label, onClick, active, done, text }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium',
        'transition-all duration-150 active:scale-95',
        done && 'text-success',
        active && !done && 'text-accent bg-accent-soft',
        !active && !done && 'text-fg-subtle hover:text-fg hover:bg-surface-strong',
      )}
    >
      <Icon size={14} strokeWidth={1.9} />
      {text && <span>{text}</span>}
    </button>
  )
}

function ErrorCard({ error, onRetry, onOpenSettings }) {
  const [showDetail, setShowDetail] = useState(false)
  const copy = ERROR_COPY[error.kind] ?? ERROR_COPY.server

  return (
    <div className="rounded-2xl border border-danger/30 bg-danger/10 p-4 max-w-xl">
      <div className="flex gap-3">
        <AlertTriangle size={17} className="mt-0.5 shrink-0 text-danger" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{copy.title}</p>
          <p className="mt-1 text-[13px] text-fg-muted leading-relaxed">{copy.body}</p>

          {(error.detail || error.message) && (
            <>
              <button
                type="button"
                onClick={() => setShowDetail((s) => !s)}
                className="mt-2 text-[11px] font-medium text-fg-subtle hover:text-fg transition"
              >
                {showDetail ? 'Hide details' : 'Show details'}
              </button>
              {showDetail && (
                <pre className="mt-2 max-h-40 overflow-auto scroll-thin rounded-lg border border-line bg-[var(--bg-deep)] p-2.5 text-[11px] font-mono text-fg-muted whitespace-pre-wrap break-words">
                  {[error.message, error.detail].filter(Boolean).join('\n')}
                </pre>
              )}
            </>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-strong px-3 py-1.5 text-xs font-medium hover:border-line-strong transition"
            >
              <RefreshCw size={13} /> Retry
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-strong px-3 py-1.5 text-xs font-medium hover:border-line-strong transition"
            >
              <Settings size={13} /> API Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
