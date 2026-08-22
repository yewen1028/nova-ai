import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Mic, MicOff, X } from 'lucide-react'
import { Bloub } from '../bloub/Bloub.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { VoiceVisualizer } from './VoiceVisualizer.jsx'
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition.js'
import { cn } from '../../lib/utils.js'

const STATUS_COPY = {
  idle: 'Tap to speak',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  blocked: 'Microphone unavailable',
}

/**
 * Full-screen voice conversation.
 *
 * Flow: listen → transcribe → send → reply → speak it → listen again, until
 * the user mutes or ends the session.
 */
export function VoiceMode({
  open,
  onClose,
  onSend,
  isLoading,
  lastAssistantMessage,
  tts,
  voiceOutputEnabled,
  onListeningChange,
}) {
  const [muted, setMuted] = useState(false)
  const [lastSpoken, setLastSpoken] = useState('')
  const spokenIdRef = useRef(null)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const { state, react } = useBloub()

  const handleFinal = useCallback(
    (text) => {
      setLastSpoken(text)
      onSend(text)
    },
    [onSend],
  )

  const speech = useSpeechRecognition({ onFinalResult: handleFinal })
  const { start, stop, isListening, liveText, supported, error } = speech

  /* Voice mode runs its own recogniser, so the shell can't infer the mascot's
     listening state from the composer — report it upward instead. */
  useEffect(() => {
    onListeningChange?.(open && isListening)
    return () => onListeningChange?.(false)
  }, [isListening, onListeningChange, open])

  useEffect(() => {
    if (!open || !supported) return undefined
    const t = setTimeout(() => start(), 280)
    return () => {
      clearTimeout(t)
      stop()
    }
  }, [open, supported, start, stop])

  // Speak each new reply, then hand the microphone back.
  useEffect(() => {
    if (!open || !lastAssistantMessage || lastAssistantMessage.error) return
    if (spokenIdRef.current === lastAssistantMessage.id) return
    spokenIdRef.current = lastAssistantMessage.id

    const resume = () => {
      if (!mutedRef.current) setTimeout(() => start(), 380)
    }

    if (voiceOutputEnabled && tts.supported) {
      tts.speak(lastAssistantMessage.content, lastAssistantMessage.id, { onEnd: resume })
    } else {
      resume()
    }
  }, [open, lastAssistantMessage, voiceOutputEnabled, tts, start])

  const close = useCallback(() => {
    stop()
    tts.stop()
    onClose()
  }, [stop, tts, onClose])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  if (!open) return null

  const status = !supported
    ? 'blocked'
    : isLoading
      ? 'thinking'
      : tts.isSpeaking
        ? 'speaking'
        : isListening
          ? 'listening'
          : 'idle'

  const caption =
    liveText ||
    (status === 'speaking' && lastAssistantMessage
      ? truncate(lastAssistantMessage.content)
      : lastSpoken || '')

  // One button covers all three microphone states, so "idle" is never a dead
  // end the user can't get out of.
  const micAction = muted ? 'unmute' : isListening ? 'mute' : 'speak'
  const MIC_LABEL = { unmute: 'Unmute', mute: 'Mute', speak: 'Speak' }[micAction]

  const onMicClick = () => {
    if (micAction === 'mute') {
      stop()
      setMuted(true)
      react('blink')
      return
    }
    setMuted(false)
    react('wide')
    if (!isLoading && !tts.isSpeaking) start()
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col bg-paper animate-fade">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 sm:px-5">
        <span className="label">Voice</span>
        <button
          type="button"
          onClick={close}
          aria-label="Close voice mode"
          className="grid h-9 w-9 place-items-center rounded-md text-fg-muted transition-colors hover:bg-surface-strong hover:text-fg"
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-9 px-6 pb-6 text-center">
        <button
          type="button"
          onClick={onMicClick}
          disabled={!supported || status === 'listening'}
          aria-label={status === 'idle' ? 'Start listening' : STATUS_COPY[status]}
          className="rounded-full transition-transform duration-200 enabled:active:scale-95 disabled:cursor-default"
        >
          <Bloub state={state} size={210} className="text-ink" />
        </button>

        <div className="flex min-h-[110px] max-w-xl flex-col items-center gap-4">
          <p className={cn('label', status === 'blocked' && 'text-fg')}>
            {status === 'thinking' ? (
              <span className="sweep">{STATUS_COPY.thinking}</span>
            ) : (
              STATUS_COPY[status]
            )}
          </p>

          <VoiceVisualizer
            active={status === 'listening' || status === 'speaking'}
            bars={11}
            height={22}
          />

          {caption && (
            <p className="text-lg leading-snug font-medium animate-fade sm:text-xl">
              “{caption}”
            </p>
          )}

          {error && (
            <p className="max-w-sm text-[13px] leading-relaxed text-fg-muted">
              {error.title} — {error.message}
            </p>
          )}
          {!supported && (
            <p className="max-w-sm text-[13px] leading-relaxed text-fg-muted">
              Voice input is not supported in this browser. Try Chrome, Edge or Safari — or close
              voice mode and type instead.
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-center gap-3 pb-10 sm:pb-14">
        <button
          type="button"
          onClick={onMicClick}
          disabled={!supported}
          aria-pressed={muted}
          className={cn(
            'inline-flex items-center gap-2 rounded-md border border-line-strong px-5 py-3',
            'text-sm font-medium transition-colors duration-150 hover:bg-surface-strong',
            'disabled:pointer-events-none disabled:opacity-40',
          )}
        >
          {muted ? <MicOff size={17} strokeWidth={1.8} /> : <Mic size={17} strokeWidth={1.8} />}
          {MIC_LABEL}
        </button>

        <button
          type="button"
          onClick={close}
          className="invert-block inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-85"
        >
          End
        </button>
      </div>
    </div>,
    document.body,
  )
}

function truncate(text, max = 140) {
  const clean = String(text)
    .replace(/[#*`>|_-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}
