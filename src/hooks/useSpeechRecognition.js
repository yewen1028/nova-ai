import { useCallback, useEffect, useRef, useState } from 'react'

const SpeechRecognitionImpl =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null

export const speechRecognitionSupported = Boolean(SpeechRecognitionImpl)

const ERRORS = {
  'not-allowed': {
    title: 'Microphone unavailable',
    message: 'Please allow microphone access in your browser and try again.',
  },
  'service-not-allowed': {
    title: 'Microphone unavailable',
    message: 'Speech recognition was blocked. Check your browser site permissions.',
  },
  'audio-capture': {
    title: 'No microphone found',
    message: 'Connect a microphone and try again.',
  },
  network: {
    title: 'Connection problem',
    message: 'Speech recognition needs an internet connection. Please check yours and retry.',
  },
  'no-speech': {
    title: "Didn't catch that",
    message: 'No speech was detected. Tap the microphone and try again.',
  },
  aborted: null, // user-initiated stop — not an error worth surfacing
}

/**
 * Web Speech API wrapper.
 *
 * Degrades gracefully: when the browser has no SpeechRecognition the hook
 * still returns a stable shape with `supported: false`, so callers never
 * need to branch on existence.
 *
 * @param {{lang?: string, continuous?: boolean, onFinalResult?: (t:string)=>void}} options
 */
export function useSpeechRecognition({
  lang = 'en-US',
  continuous = false,
  onFinalResult,
} = {}) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('') // final text this session
  const [interim, setInterim] = useState('') // live, not-yet-final text
  const [error, setError] = useState(null)

  const recognitionRef = useRef(null)
  const finalRef = useRef('')
  const callbackRef = useRef(onFinalResult)
  callbackRef.current = onFinalResult

  useEffect(() => {
    if (!SpeechRecognitionImpl) return undefined

    const recognition = new SpeechRecognitionImpl()
    recognition.lang = lang
    recognition.continuous = continuous
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setError(null)
      setIsListening(true)
    }

    recognition.onresult = (event) => {
      let live = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]
        const text = result[0]?.transcript ?? ''
        if (result.isFinal) {
          finalRef.current = `${finalRef.current} ${text}`.trim()
        } else {
          live += text
        }
      }
      setInterim(live)
      setTranscript(finalRef.current)
    }

    recognition.onerror = (event) => {
      const mapped = ERRORS[event.error]
      if (mapped !== undefined && mapped !== null) setError(mapped)
      else if (mapped === undefined) {
        setError({
          title: 'Voice input failed',
          message: `Speech recognition error: ${event.error}.`,
        })
      }
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
      setInterim('')
      const text = finalRef.current.trim()
      if (text) callbackRef.current?.(text)
    }

    recognitionRef.current = recognition
    return () => {
      recognition.onstart = null
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      try {
        recognition.abort()
      } catch {
        /* already stopped */
      }
      recognitionRef.current = null
    }
  }, [lang, continuous])

  const start = useCallback(() => {
    if (!recognitionRef.current) {
      setError({
        title: 'Voice input unavailable',
        message: 'Voice input is not supported in this browser. Try Chrome, Edge, or Safari.',
      })
      return
    }
    finalRef.current = ''
    setTranscript('')
    setInterim('')
    setError(null)
    try {
      recognitionRef.current.start()
    } catch {
      // start() throws if already running — harmless, keep the UI honest.
      setIsListening(true)
    }
  }, [])

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop()
    } catch {
      /* not running */
    }
    setIsListening(false)
  }, [])

  const toggle = useCallback(() => {
    if (isListening) stop()
    else start()
  }, [isListening, start, stop])

  const reset = useCallback(() => {
    finalRef.current = ''
    setTranscript('')
    setInterim('')
    setError(null)
  }, [])

  return {
    supported: speechRecognitionSupported,
    isListening,
    transcript,
    interim,
    liveText: `${transcript} ${interim}`.trim(),
    error,
    start,
    stop,
    toggle,
    reset,
    dismissError: () => setError(null),
  }
}
