import { useCallback, useEffect, useRef, useState } from 'react'

export const speechSynthesisSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window

/** Strip Markdown so the synthesiser doesn't read out asterisks and pipes. */
export function speakableText(markdown = '') {
  return String(markdown)
    .replace(/```[\s\S]*?```/g, ' (code block) ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\|.*\|\s*$/gm, '')
    .replace(/^\s*-{3,}\s*$/gm, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Browser SpeechSynthesis wrapper.
 * Tracks which message id is currently speaking so message rows can show
 * the right play/stop affordance.
 */
export function useSpeechSynthesis() {
  const [speakingId, setSpeakingId] = useState(null)
  const [error, setError] = useState(null)
  const voiceRef = useRef(null)

  // Pick a decent English voice once the list is populated (async in Chrome).
  useEffect(() => {
    if (!speechSynthesisSupported) return undefined
    const pick = () => {
      const voices = window.speechSynthesis.getVoices()
      if (!voices.length) return
      voiceRef.current =
        voices.find((v) => /Google (UK|US) English/i.test(v.name)) ||
        voices.find((v) => v.lang?.startsWith('en') && v.localService === false) ||
        voices.find((v) => v.lang?.startsWith('en')) ||
        voices[0]
    }
    pick()
    window.speechSynthesis.addEventListener('voiceschanged', pick)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', pick)
  }, [])

  const stop = useCallback(() => {
    if (!speechSynthesisSupported) return
    window.speechSynthesis.cancel()
    setSpeakingId(null)
  }, [])

  const speak = useCallback(
    (text, id = 'default', { onEnd } = {}) => {
      if (!speechSynthesisSupported) {
        setError('Voice output is not supported in this browser.')
        return
      }
      const clean = speakableText(text)
      if (!clean) return

      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(clean)
      if (voiceRef.current) utterance.voice = voiceRef.current
      utterance.rate = 1.02
      utterance.pitch = 1
      utterance.onstart = () => setSpeakingId(id)
      utterance.onend = () => {
        setSpeakingId(null)
        onEnd?.()
      }
      utterance.onerror = () => {
        setSpeakingId(null)
        onEnd?.()
      }
      // Chrome occasionally needs a tick after cancel() before speaking.
      setTimeout(() => window.speechSynthesis.speak(utterance), 0)
    },
    [],
  )

  const toggle = useCallback(
    (text, id) => {
      if (speakingId === id) stop()
      else speak(text, id)
    },
    [speakingId, speak, stop],
  )

  useEffect(() => () => speechSynthesisSupported && window.speechSynthesis.cancel(), [])

  return {
    supported: speechSynthesisSupported,
    speakingId,
    isSpeaking: speakingId !== null,
    error,
    speak,
    stop,
    toggle,
    dismissError: () => setError(null),
  }
}
