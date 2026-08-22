import { Mic, MicOff } from 'lucide-react'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn } from '../../lib/utils.js'

/**
 * Microphone toggle for the composer. Unsupported browsers get a disabled
 * button with an explanation rather than a control that silently does nothing.
 */
export function VoiceButton({ listening, supported, disabled, onClick, className }) {
  const { react } = useBloub()
  const label = !supported
    ? 'Voice input is not supported in this browser'
    : listening
      ? 'Stop listening'
      : 'Start voice input'

  return (
    <button
      type="button"
      onClick={() => {
        react(listening ? 'blink' : 'wide')
        onClick()
      }}
      disabled={!supported || disabled}
      title={label}
      aria-label={label}
      aria-pressed={listening}
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-md',
        'transition-all duration-150 active:scale-[0.94]',
        'disabled:opacity-35 disabled:pointer-events-none',
        listening ? 'invert-block' : 'text-fg-subtle hover:bg-surface-strong hover:text-fg',
        className,
      )}
    >
      {supported ? (
        <Mic size={17} strokeWidth={1.75} />
      ) : (
        <MicOff size={17} strokeWidth={1.75} />
      )}
    </button>
  )
}
