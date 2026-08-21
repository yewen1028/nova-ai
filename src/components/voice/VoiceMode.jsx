import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Mic, MicOff, PhoneOff, X } from 'lucide-react'
import { Orb } from '../ui/Orb.jsx'
import { VoiceVisualizer } from '../voice/VoiceVisualizer.jsx'
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition.js'
import { cn } from '../../lib/utils.js'

const STATUS_COPY = {
  idle: 'Tap the microphone to speak',
  listening: 'Listening…',
  thinking: 'Thinking…',
  speaking: 'Speaking…',
  blocked: 'Microphone unavailable',
}

/**
 * Full-screen conversational voice interface.
 *
 * Flow: listen → transcribe → send → assistant replies → speak it →
 * listen again, until the user mutes or ends the session.
 */
export function VoiceMode({
  open,
  onClose,
  onSend,
  isLoading,
  lastAssistantMessage,
  tts,
  voiceOutputEnabled,
}) {
  const [muted, setMuted] = useState(false)
  const [lastSpoken, setLastSpoken] = useState('')
  const spokenIdRef = useRef(null)
  const mutedRef = useRef(muted)
  mutedRef.current = muted

  const handleFinal = useCallback(
    (text) => {
      setLastSpoken(text)
      onSend(text)
    },
    [onSend],
  )

  const speech = useSpeechRecognition({ onFinalResult: handleFinal })
  const { start, stop, isListening, liveText, supported, error } = speech

  // Start listening as soon as the modal opens.
  useEffect(() => {
    if (!open || !supported) return undefined
    const t = setTimeout(() => start(), 280)
    return () => {
      clearTimeout(t)
      stop()
    }
  }, [open, supported, start, stop])

  // Speak each new assistant reply, then hand the mic back to the user.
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

  const orbState =
    status === 'listening' ? 'listening' : status === 'speaking' ? 'speaking' : status === 'thinking' ? 'thinking' : 'idle'

  const caption =
    liveText ||
    (status === 'speaking' && lastAssistantMessage
      ? truncate(lastAssistantMessage.content)
      : lastSpoken || '')

  // One button covers the three states the mic can be in, so "idle" is never
  // a dead end the user can't get out of.
  const micAction = muted ? 'unmute' : isListening ? 'mute' : 'speak'
  const MIC_LABEL = { unmute: 'Unmute', mute: 'Mute', speak: 'Speak' }[micAction]

  const onMicClick = () => {
    if (micAction === 'mute') {
      stop()
      setMuted(true)
      return
    }
    setMuted(false)
    if (!isLoading && !tts.isSpeaking) start()
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col animate-fade">
      {/* backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(90% 70% at 50% 30%, color-mix(in srgb, var(--accent) 18%, var(--bg-deep)) 0%, var(--bg-deep) 62%)',
        }}
      />
      <div className="absolute inset-0 backdrop-blur-2xl" />

      <div className="relative flex-1 flex flex-col min-h-0">
        {/* header */}
        <div className="flex items-center justify-between px-5 h-16 shrink-0">
          <span className="text-[13px] font-semibold tracking-[0.18em] uppercase text-fg-muted">
            NOVA AI
          </span>
          <button
            type="button"
            onClick={close}
            aria-label="Close voice mode"
            className="p-2 rounded-xl text-fg-muted hover:text-fg hover:bg-surface-strong transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* stage */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-8 px-6 pb-6 text-center">
          <button
            type="button"
            onClick={onMicClick}
            disabled={!supported || status === 'listening'}
            aria-label={status === 'idle' ? 'Start listening' : STATUS_COPY[status]}
            className="rounded-full transition-transform duration-300 enabled:hover:scale-[1.03] enabled:active:scale-95 disabled:cursor-default"
          >
            <Orb
              state={orbState}
              size={200}
              level={status === 'speaking' ? 0.6 : status === 'listening' ? 0.35 : 0}
              parallax={22}
              className="animate-pop"
            />
          </button>

          <div className="min-h-[92px] max-w-xl flex flex-col items-center gap-4">
            <p
              className={cn(
                'text-sm font-medium tracking-wide',
                status === 'listening' && 'text-accent',
                status === 'blocked' && 'text-danger',
              )}
            >
              {status === 'thinking' ? (
                <span className="shimmer">{STATUS_COPY.thinking}</span>
              ) : (
                STATUS_COPY[status]
              )}
            </p>

            <VoiceVisualizer
              active={status === 'listening' || status === 'speaking'}
              bars={11}
              height={26}
            />

            {caption && (
              <p className="text-lg sm:text-xl font-medium leading-snug text-fg animate-fade">
                “{caption}”
              </p>
            )}

            {error && (
              <p className="text-[13px] text-danger max-w-sm leading-relaxed">
                {error.title} — {error.message}
              </p>
            )}
            {!supported && (
              <p className="text-[13px] text-fg-muted max-w-sm leading-relaxed">
                Voice input is not supported in this browser. Try Chrome, Edge, or Safari — or
                close voice mode and type instead.
              </p>
            )}
          </div>
        </div>

        {/* controls */}
        <div className="shrink-0 flex items-center justify-center gap-4 pb-10 sm:pb-14">
          <button
            type="button"
            onClick={onMicClick}
            disabled={!supported}
            aria-pressed={muted}
            className={cn(
              'flex items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold',
              'glass-strong border border-line transition-all duration-200 active:scale-95',
              'disabled:opacity-40 disabled:pointer-events-none',
              muted ? 'text-danger' : 'text-fg',
            )}
          >
            {muted ? <MicOff size={18} /> : <Mic size={18} />}
            {MIC_LABEL}
          </button>

          <button
            type="button"
            onClick={close}
            className="flex items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white transition-all duration-200 active:scale-95 hover:-translate-y-px"
            style={{
              background: 'linear-gradient(135deg, var(--danger), #b3223c)',
              boxShadow: '0 10px 30px -12px var(--danger)',
            }}
          >
            <PhoneOff size={18} />
            End
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function truncate(text, max = 140) {
  const clean = String(text).replace(/[#*`>|_-]/g, '').replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}
