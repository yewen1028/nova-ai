/**
 * Animation runtime for the bloub mascot.
 *
 * Deliberately library-free: one shared rAF clock and one shared pointer
 * listener feed every mounted mascot, so a page can show several without
 * paying for several loops. Frames are written straight to the SVG nodes —
 * React never re-renders per frame.
 */

import { SAMPLES } from './shapes.js'

const TAU = Math.PI * 2

/* ------------------------------------------------------------------ *
 * math
 * ------------------------------------------------------------------ */

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const lerp = (a, b, t) => a + (b - a) * t

export const ease = {
  linear: (t) => t,
  outQuint: (t) => 1 - (1 - t) ** 5,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutCubic: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
}

/** Smooth 0→1→0 hump, used for one-shot pops. */
export const hump = (t) => Math.sin(clamp01(t) * Math.PI)

/* ------------------------------------------------------------------ *
 * shared clock
 * ------------------------------------------------------------------ */

const tickers = new Set()
let frame = 0
let origin = 0

function loop(now) {
  const t = (now - origin) / 1000
  for (const fn of tickers) fn(t)
  frame = requestAnimationFrame(loop)
}

/** Subscribe to the shared clock. Returns an unsubscribe function. */
export function subscribe(fn) {
  if (!tickers.size) {
    origin = performance.now()
    frame = requestAnimationFrame(loop)
  }
  tickers.add(fn)
  return () => {
    tickers.delete(fn)
    if (!tickers.size) cancelAnimationFrame(frame)
  }
}

/**
 * Whether the mascot may animate: the app's own toggle writes `data-motion`
 * on <html>, and the OS preference overrides everything.
 */
export function motionEnabled() {
  if (typeof document === 'undefined') return true
  if (document.documentElement.dataset.motion === 'off') return false
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/* ------------------------------------------------------------------ *
 * shared pointer
 * ------------------------------------------------------------------ */

/** Latest pointer position in client coordinates, or null before first move. */
export const pointer = { x: 0, y: 0, seen: false }

let pointerBound = false

export function trackPointer() {
  if (pointerBound || typeof window === 'undefined') return
  pointerBound = true
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.seen = true
    },
    { passive: true },
  )
}

/* ------------------------------------------------------------------ *
 * pose
 * ------------------------------------------------------------------ */

/**
 * A pose is a flat bag of numbers plus a silhouette, so two poses can be
 * blended without special-casing. Distances are in body radii: the
 * silhouette's widest point sits at 1.
 */
export function pose(o = {}) {
  return {
    shape: o.shape ?? null, // null = the rig's resting silhouette
    rot: o.rot ?? 0, // body rotation, radians
    cx: o.cx ?? 0,
    cy: o.cy ?? 0,
    sx: o.sx ?? 1,
    sy: o.sy ?? 1,
    scale: o.scale ?? 1,

    split: o.split ?? 0.3, // half the gap between the eyes
    eyeY: o.eyeY ?? 0.02,
    eyeW: o.eyeW ?? 0.2,
    eyeH: o.eyeH ?? 0.42,
    openL: o.openL ?? 1,
    openR: o.openR ?? 1,
    tiltL: o.tiltL ?? 0, // per-eye rotation in radians — carries the mood
    tiltR: o.tiltR ?? 0,
    eyeAlpha: o.eyeAlpha ?? 1,
    // 0 = capsule eyes, 1 = curved eyes. Both are always drawn and their
    // opacities cross-fade, which is what makes the two forms morphable.
    arc: o.arc ?? 0,
    arcDir: o.arcDir ?? 1, // +1 bows upward (happy), -1 bows downward (sad)

    yaw: o.yaw ?? 0, // gaze, degrees
    pitch: o.pitch ?? 0,
    roll: o.roll ?? 0,

    ring: o.ring ?? 0, // expanding halo, 0→1
    ringAlpha: o.ringAlpha ?? 0,
    dots: o.dots ?? [], // {x, y, r, alpha} in body radii
  }
}

const EMPTY_DOT = { x: 0, y: 0, r: 0, alpha: 0 }

function lerpDots(a, b, t) {
  const n = Math.max(a.length, b.length)
  if (!n) return []
  const out = new Array(n)
  for (let i = 0; i < n; i++) {
    // A dot that only exists on one side fades from / to nothing in place,
    // which keeps a count change from reading as a jump.
    const from = a[i] ?? { ...(b[i] ?? EMPTY_DOT), r: 0, alpha: 0 }
    const to = b[i] ?? { ...(a[i] ?? EMPTY_DOT), r: 0, alpha: 0 }
    out[i] = {
      x: lerp(from.x, to.x, t),
      y: lerp(from.y, to.y, t),
      r: lerp(from.r, to.r, t),
      alpha: lerp(from.alpha ?? 1, to.alpha ?? 1, t),
      // Tone is categorical, so it snaps to whichever side actually declares
      // the dot rather than blending into an invalid in-between.
      ink: (b[i] ?? a[i])?.ink ?? false,
    }
  }
  return out
}

const SCALARS = [
  'rot', 'cx', 'cy', 'sx', 'sy', 'scale',
  'split', 'eyeY', 'eyeW', 'eyeH', 'openL', 'openR', 'tiltL', 'tiltR', 'eyeAlpha',
  'arc', 'arcDir',
  'yaw', 'pitch', 'roll', 'ring', 'ringAlpha',
]

export function lerpPose(a, b, t) {
  if (t <= 0) return a
  if (t >= 1) return b
  const out = {}
  for (const k of SCALARS) out[k] = lerp(a[k], b[k], t)

  const sa = a.shape
  const sb = b.shape
  if (sa === sb) {
    out.shape = sa
  } else {
    const blended = new Array(SAMPLES)
    for (let i = 0; i < SAMPLES; i++) blended[i] = lerp(sa[i], sb[i], t)
    out.shape = blended
  }

  out.dots = lerpDots(a.dots, b.dots, t)
  return out
}

/* ------------------------------------------------------------------ *
 * geometry
 * ------------------------------------------------------------------ */

const n2 = (v) => Math.round(v * 100) / 100

/**
 * Turn polar samples into a closed path. Control points come from a
 * Catmull-Rom spline through the samples, so corners stay crisp on a hexagon
 * while a circle stays perfectly round.
 */
export function radiiToPath(radii, p, unit) {
  const n = radii.length
  const cos = Math.cos(p.rot)
  const sin = Math.sin(p.rot)
  const s = unit * p.scale

  const xs = new Array(n)
  const ys = new Array(n)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const rx = Math.cos(a) * radii[i] * p.sx
    const ry = Math.sin(a) * radii[i] * p.sy
    xs[i] = (rx * cos - ry * sin + p.cx) * s
    ys[i] = (rx * sin + ry * cos + p.cy) * s
  }

  let d = `M${n2(xs[0])} ${n2(ys[0])}`
  for (let i = 0; i < n; i++) {
    const p0 = (i - 1 + n) % n
    const p2 = (i + 1) % n
    const p3 = (i + 2) % n
    d +=
      `C${n2(xs[i] + (xs[p2] - xs[p0]) / 6)} ${n2(ys[i] + (ys[p2] - ys[p0]) / 6)},` +
      `${n2(xs[p2] - (xs[p3] - xs[i]) / 6)} ${n2(ys[p2] - (ys[p3] - ys[i]) / 6)},` +
      `${n2(xs[p2])} ${n2(ys[p2])}`
  }
  return `${d}Z`
}

/* ------------------------------------------------------------------ *
 * blink
 * ------------------------------------------------------------------ */

const BLINK_MS = 0.13

/** 1 = open, 0 = shut. Two blinks in quick succession now and then. */
export function blinkCurve(t, nextAt) {
  const dt = t - nextAt
  if (dt < 0 || dt > BLINK_MS) return 1
  return 1 - Math.sin((dt / BLINK_MS) * Math.PI) ** 0.7
}

export function nextBlink(t) {
  return t + 1.8 + Math.random() * 4.2
}
