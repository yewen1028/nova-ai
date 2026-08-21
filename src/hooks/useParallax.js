import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/utils.js'

/**
 * Publishes normalised pointer position (-1 → 1) as CSS custom properties
 * on <html>: `--px` and `--py`. Any element can then opt into parallax
 * with `translate3d(calc(var(--px) * 20px), ...)`.
 *
 * One rAF-throttled listener for the whole app, and it stays idle on
 * touch devices and when reduced motion is requested.
 */
export function useParallax(enabled = true) {
  const frame = useRef(0)
  const target = useRef({ x: 0, y: 0 })
  const current = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const root = document.documentElement
    if (!enabled || prefersReducedMotion() || window.matchMedia('(hover: none)').matches) {
      root.style.setProperty('--px', '0')
      root.style.setProperty('--py', '0')
      return undefined
    }

    const onMove = (e) => {
      target.current.x = (e.clientX / window.innerWidth) * 2 - 1
      target.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }

    const tick = () => {
      // Ease toward the pointer so movement feels weighted, not twitchy.
      current.current.x += (target.current.x - current.current.x) * 0.045
      current.current.y += (target.current.y - current.current.y) * 0.045
      root.style.setProperty('--px', current.current.x.toFixed(4))
      root.style.setProperty('--py', current.current.y.toFixed(4))
      frame.current = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    frame.current = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame.current)
    }
  }, [enabled])
}
