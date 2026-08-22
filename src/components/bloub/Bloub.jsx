import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BASE_SHAPE } from './shapes.js'
import {
  blinkCurve,
  clamp01,
  ease,
  lerp,
  lerpPose,
  motionEnabled,
  nextBlink,
  pointer,
  radiiToPath,
  subscribe,
  trackPointer,
} from './engine.js'
import { DEFAULT_STATE, getState } from './poses.js'
import { cn } from '../../lib/utils.js'

/* The mascot is drawn in a 200×200 box so a burst can throw particles well
   past the body without needing overflow. */
const BOX = 200
const UNIT = 62 // pixels per body radius
const MAX_DOTS = 6
const MIN_EYE = 0.045 // a shut eye stays a visible dash, never nothing

const deg = (rad) => (rad * 180) / Math.PI
const clampSigned = (v) => (v < -1 ? -1 : v > 1 ? 1 : v)

function resolveShape(p) {
  if (!p.shape) p.shape = BASE_SHAPE
  return p
}

/** Tracks the app's motion toggle and the OS reduced-motion preference. */
function useMotionEnabled() {
  const [on, setOn] = useState(motionEnabled)

  useEffect(() => {
    const update = () => setOn(motionEnabled())
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    mq.addEventListener('change', update)
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    })
    update()
    return () => {
      mq.removeEventListener('change', update)
      observer.disconnect()
    }
  }, [])

  return on
}

/**
 * The animated bloub.
 *
 * Frames are written straight to the SVG nodes from a shared rAF clock, so
 * `state` is the only prop that ever causes a React render.
 */
export function Bloub({
  state = DEFAULT_STATE,
  size = 120,
  gaze = true,
  reactive = true,
  className,
  title,
}) {
  const animate = useMotionEnabled() && reactive
  const svgRef = useRef(null)
  const rootRef = useRef(null)
  const bodyRef = useRef(null)
  const ringRef = useRef(null)
  const eyeRefs = useRef([])
  const arcRefs = useRef([])
  const dotRefs = useRef([])

  /* Everything the frame loop needs lives in one mutable bag — React state
     would mean a render per frame, which is exactly what we're avoiding. */
  const rig = useRef({
    id: state,
    enteredAt: 0,
    frozen: null, // pose captured at the instant of a state change
    blinkAt: -10,
    gx: 0,
    gy: 0,
  }).current

  /* Lets the loop see the newest state without being re-subscribed. */
  const pending = useRef(state)
  pending.current = state

  const paint = useRef((p, t) => {
    const body = bodyRef.current
    if (!body) return

    body.setAttribute('d', radiiToPath(p.shape, p, UNIT))
    rootRef.current.setAttribute('transform', p.roll ? `rotate(${p.roll.toFixed(2)})` : '')

    const ring = ringRef.current
    const ringOn = p.ringAlpha > 0.01
    ring.style.opacity = ringOn ? p.ringAlpha.toFixed(3) : '0'
    if (ringOn) ring.setAttribute('r', (UNIT * (1 + p.ring * 0.55)).toFixed(1))

    /* eyes — gaze rides on top of the pose's own yaw/pitch */
    const canBlink = getState(rig.id).gaze !== false
    const blink = canBlink ? blinkCurve(t, rig.blinkAt) : 1
    const ex = (p.cx + p.yaw / 620) * UNIT
    const ey = (p.cy + p.eyeY + p.pitch / 700) * UNIT
    const alpha = clamp01(p.eyeAlpha)

    const curved = clamp01(p.arc) * blink
    for (let i = 0; i < 2; i++) {
      const el = eyeRefs.current[i]
      const arcEl = arcRefs.current[i]
      if (!el || !arcEl) continue

      const open = Math.max(MIN_EYE, (i ? p.openR : p.openL) * blink * p.eyeH)
      const w = p.eyeW * UNIT * p.sx
      const h = open * UNIT
      const cx = (i ? p.split : -p.split) * UNIT * p.sx + ex
      const tilt = i ? p.tiltR : p.tiltL
      const spin = tilt ? `rotate(${deg(tilt).toFixed(1)} ${cx.toFixed(2)} ${ey.toFixed(2)})` : ''

      el.setAttribute('x', (cx - w / 2).toFixed(2))
      el.setAttribute('y', (ey - h / 2).toFixed(2))
      el.setAttribute('width', w.toFixed(2))
      el.setAttribute('height', h.toFixed(2))
      el.setAttribute('rx', (Math.min(w, h) / 2).toFixed(2))
      el.setAttribute('transform', spin)
      el.style.opacity = (alpha * (1 - curved)).toFixed(3)

      arcEl.style.opacity = (alpha * curved).toFixed(3)
      if (curved > 0.01) {
        const hw = p.eyeW * 1.05 * UNIT * p.sx
        const rise = p.eyeH * 1.15 * UNIT * p.arcDir
        arcEl.setAttribute(
          'd',
          `M${(cx - hw).toFixed(2)} ${ey.toFixed(2)}` +
            `Q${cx.toFixed(2)} ${(ey - rise).toFixed(2)} ${(cx + hw).toFixed(2)} ${ey.toFixed(2)}`,
        )
        arcEl.setAttribute('stroke-width', (p.eyeW * 0.78 * UNIT).toFixed(2))
        arcEl.setAttribute('transform', spin)
      }
    }

    /* dots — thinking pips, sleep z's, burst particles */
    for (let i = 0; i < MAX_DOTS; i++) {
      const el = dotRefs.current[i]
      if (!el) continue
      const d = p.dots[i]
      if (!d || d.r <= 0.001 || d.alpha <= 0.01) {
        el.style.opacity = '0'
        continue
      }
      el.style.opacity = d.alpha.toFixed(3)
      el.setAttribute('cx', ((d.x + p.cx) * UNIT).toFixed(2))
      el.setAttribute('cy', ((d.y + p.cy) * UNIT).toFixed(2))
      el.setAttribute('r', (d.r * UNIT).toFixed(2))
      el.setAttribute('fill', d.ink ? 'currentColor' : 'var(--paper)')
    }
  }).current

  /* animated path */
  useLayoutEffect(() => {
    if (!animate) return undefined
    trackPointer()

    return subscribe((t) => {
      // The shared clock restarts whenever the last mascot unmounts; rebase
      // instead of letting the current state look like it began in the future.
      if (t < rig.enteredAt) rig.enteredAt = t

      if (pending.current !== rig.id) {
        rig.frozen = compose(rig, t)
        rig.id = pending.current
        rig.enteredAt = t
      }
      if (t > rig.blinkAt + 1) rig.blinkAt = nextBlink(t)

      const p = compose(rig, t)
      applyGaze(p, svgRef.current, rig, gaze)
      paint(p, t)
    })
  }, [animate, gaze, paint, rig])

  /* static path — one settled frame, redrawn only when the state changes */
  useEffect(() => {
    if (animate) return
    rig.id = state
    rig.frozen = null
    rig.enteredAt = 0
    const def = getState(state)
    paint(resolveShape(def.pose(Math.min(0.45, def.duration / 2))), 0)
  }, [animate, paint, rig, state])

  return (
    <svg
      ref={svgRef}
      viewBox={`${-BOX / 2} ${-BOX / 2} ${BOX} ${BOX}`}
      width={size}
      height={size}
      className={cn('block shrink-0', className)}
      role={title ? 'img' : 'presentation'}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      <g ref={rootRef}>
        <circle
          ref={ringRef}
          cx="0"
          cy="0"
          r={UNIT}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ opacity: 0 }}
        />
        <path ref={bodyRef} d="" fill="currentColor" />
        {[0, 1].map((i) => (
          <rect
            key={i}
            ref={(el) => {
              eyeRefs.current[i] = el
            }}
            x="0"
            y="0"
            width="0"
            height="0"
            fill="var(--paper)"
          />
        ))}
        {[0, 1].map((i) => (
          <path
            key={i}
            ref={(el) => {
              arcRefs.current[i] = el
            }}
            d=""
            fill="none"
            stroke="var(--paper)"
            strokeLinecap="round"
            style={{ opacity: 0 }}
          />
        ))}
        {Array.from({ length: MAX_DOTS }, (_, i) => (
          <circle
            key={i}
            ref={(el) => {
              dotRefs.current[i] = el
            }}
            cx="0"
            cy="0"
            r="0"
            fill="var(--paper)"
            style={{ opacity: 0 }}
          />
        ))}
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ *
 * frame composition
 * ------------------------------------------------------------------ */

/** The current state's pose, cross-faded from the pose it interrupted. */
function compose(rig, t) {
  const def = getState(rig.id)
  const age = Math.max(0, t - rig.enteredAt)
  const current = resolveShape(def.pose(age))
  if (!rig.frozen || age >= def.morph) return current
  return lerpPose(rig.frozen, current, ease.outQuint(clamp01(age / def.morph)))
}

/**
 * Nudge body and eyes toward the pointer. The offset is smoothed rather than
 * snapped, so a fast cursor reads as the mascot following it, not twitching.
 */
function applyGaze(p, svg, rig, enabled) {
  const allowed = enabled && getState(rig.id).gaze !== false && pointer.seen
  let tx = 0
  let ty = 0

  if (allowed && svg) {
    const box = svg.getBoundingClientRect()
    // Full deflection at roughly a viewport-half away, so the mascot keeps
    // tracking the cursor across the whole page and not only right beside it.
    tx = clampSigned((pointer.x - (box.left + box.width / 2)) / (window.innerWidth * 0.5))
    ty = clampSigned((pointer.y - (box.top + box.height / 2)) / (window.innerHeight * 0.5))
  }

  rig.gx = lerp(rig.gx, tx, 0.12)
  rig.gy = lerp(rig.gy, ty, 0.12)

  p.yaw += rig.gx * 34
  p.pitch += rig.gy * 26
  p.cx += rig.gx * 0.028
  p.cy += rig.gy * 0.022
  return p
}

/* ------------------------------------------------------------------ *
 * static mark
 * ------------------------------------------------------------------ */

const MARK_PATH = radiiToPath(
  BASE_SHAPE,
  { rot: 0, cx: 0, cy: 0, sx: 1, sy: 1, scale: 1 },
  UNIT,
)

/**
 * Non-animated bloub for message rows and dense lists, where one rig per row
 * would be wasteful. Blinks on a CSS keyframe and nothing else.
 */
export function BloubMark({ size = 28, className, blink = true }) {
  return (
    <svg
      viewBox={`${-BOX / 2} ${-BOX / 2} ${BOX} ${BOX}`}
      width={size}
      height={size}
      className={cn('block shrink-0', className)}
      aria-hidden="true"
      focusable="false"
    >
      <path d={MARK_PATH} fill="currentColor" />
      <g className={blink ? 'bloub-blink' : undefined}>
        <rect x={-0.3 * UNIT - 6} y={-13} width="12" height="26" rx="6" fill="var(--paper)" />
        <rect x={0.3 * UNIT - 6} y={-13} width="12" height="26" rx="6" fill="var(--paper)" />
      </g>
    </svg>
  )
}
