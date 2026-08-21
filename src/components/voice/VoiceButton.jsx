import { Mic, MicOff } from 'lucide-react'
import { cn } from '../../lib/utils.js'

/**
 * Microphone toggle for the composer.
 * Idle → outlined mic. Listening → glowing, pulsing mic.
 * Unsupported → disabled with an explanatory tooltip (never silently dead).
 */
export function VoiceButton({ listening, supported, disabled, onClick, className }) {
  const label = !supported
    ? 'Voice input is not supported in this browser'
    : listening
      ? 'Stop listening'
      : 'Start voice input'

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!supported || disabled}
      title={label}
      aria-label={label}
      aria-pressed={listening}
      className={cn(
        'relative grid place-items-center h-10 w-10 rounded-xl shrink-0',
        'transition-all duration-200 active:scale-95',
        'disabled:opacity-35 disabled:cursor-not-allowed',
        listening
          ? 'text-white'
          : 'text-fg-muted hover:text-fg hover:bg-surface-strong',
        className,
      )}
      style={
        listening
          ? {
              background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
              boxShadow: '0 0 26px -4px var(--accent)',
            }
          : undefined
      }
    >
      {listening && (
        <span className="absolute inset-0 rounded-xl border border-accent/60 animate-pulse-ring" />
      )}
      {supported ? (
        <Mic size={18} strokeWidth={1.9} className="relative" />
      ) : (
        <MicOff size={18} strokeWidth={1.9} />
      )}
    </button>
  )
}
