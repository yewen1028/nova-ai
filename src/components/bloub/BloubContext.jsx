import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { getState } from './poses.js'

/**
 * One mascot, many callers.
 *
 * `setBase` describes what the app is *doing* (idle, listening, thinking…).
 * `react` fires a short one-shot on top of it, so any control anywhere in the
 * tree can make the bloub respond without owning its state.
 */

const IDLE_MS = 45_000
const WAKE_THROTTLE_MS = 800

const FALLBACK = {
  state: 'idle',
  base: 'idle',
  setBase: () => {},
  react: () => {},
}

const BloubContext = createContext(FALLBACK)

export function BloubProvider({ children }) {
  const [base, setBase] = useState('idle')
  const [reaction, setReaction] = useState(null)
  const [dormant, setDormant] = useState(false)
  const timer = useRef(0)

  const react = useCallback((id, ms) => {
    const def = getState(id)
    // Resting states are the app's business; reactions must end on their own.
    if (def.hold) return
    clearTimeout(timer.current)
    setReaction(id)
    timer.current = setTimeout(() => setReaction(null), ms ?? def.duration * 1000)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  /* Nod off after a long stretch of nothing, wake on any sign of life. */
  useEffect(() => {
    let sleepTimer = 0
    let last = 0

    const wake = () => {
      const now = Date.now()
      if (now - last < WAKE_THROTTLE_MS) return
      last = now
      setDormant((d) => (d ? false : d))
      clearTimeout(sleepTimer)
      sleepTimer = setTimeout(() => setDormant(true), IDLE_MS)
    }

    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']
    for (const e of events) window.addEventListener(e, wake, { passive: true })
    wake()

    return () => {
      clearTimeout(sleepTimer)
      for (const e of events) window.removeEventListener(e, wake)
    }
  }, [])

  const value = useMemo(() => {
    const resting = dormant && base === 'idle' ? 'sleep' : base
    return { state: reaction ?? resting, base, setBase, react }
  }, [base, dormant, reaction, react])

  return <BloubContext.Provider value={value}>{children}</BloubContext.Provider>
}

export function useBloub() {
  return useContext(BloubContext)
}
