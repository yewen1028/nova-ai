/**
 * The bloub's vocabulary.
 *
 * Each entry is a small state machine of its own: `pose(t)` is evaluated
 * every frame with the seconds elapsed since the state was entered, and the
 * rig cross-fades from whatever was on screen over `morph` seconds.
 *
 * `hold: true` marks a resting state the mascot can sit in indefinitely.
 * Everything else is a one-shot reaction that reverts once `duration` is up.
 */

import { SHAPES } from './shapes.js'
import { clamp01, ease, hump, pose } from './engine.js'

const TAU = Math.PI * 2

/** Repeating 0→1 ramp with `period` seconds per cycle. */
const cycle = (t, period) => (t % period) / period

const STATES = {
  /* ---------------- resting states ---------------- */

  idle: {
    duration: 3.4,
    morph: 0.45,
    hold: true,
    gaze: true,
    pose: (t) => {
      const b = Math.sin(cycle(t, 3.4) * TAU)
      return pose({ sy: 1 + b * 0.024, sx: 1 - b * 0.02, cy: -b * 0.022 })
    },
  },

  /** The user is typing — bloub leans in and opens its eyes a little wider. */
  attentive: {
    duration: 1.9,
    morph: 0.3,
    hold: true,
    gaze: true,
    pose: (t) => {
      const b = Math.sin(cycle(t, 1.9) * TAU)
      return pose({
        scale: 1.05,
        sy: 1 + b * 0.03,
        sx: 1 - b * 0.024,
        cy: 0.012 - b * 0.018,
        split: 0.275,
        eyeW: 0.225,
        eyeH: 0.56,
      })
    },
  },

  thinking: {
    duration: 2.4,
    morph: 0.4,
    hold: true,
    gaze: false,
    pose: (t) => {
      const dots = [0, 1, 2].map((i) => {
        const p = cycle(t + i * 0.22, 1.1)
        return {
          x: (i - 1) * 0.36,
          y: -0.34 * Math.sin(clamp01(p * 1.6) * Math.PI),
          r: 0.105,
          alpha: 1,
        }
      })
      const b = Math.sin(cycle(t, 2.4) * TAU)
      return pose({ eyeAlpha: 0, sx: 1 + b * 0.03, sy: 1 - b * 0.028, dots })
    },
  },

  listening: {
    duration: 1.5,
    morph: 0.35,
    hold: true,
    gaze: true,
    pose: (t) => {
      const p = cycle(t, 1.5)
      const b = Math.sin(p * TAU)
      return pose({
        scale: 1 + b * 0.035,
        eyeH: 0.52,
        eyeW: 0.23,
        ring: ease.outCubic(p),
        ringAlpha: (1 - p) * 0.9,
      })
    },
  },

  speaking: {
    duration: 0.58,
    morph: 0.25,
    hold: true,
    gaze: true,
    pose: (t) => {
      const b = Math.sin(cycle(t, 0.58) * TAU)
      const s = Math.sin(cycle(t, 0.23) * TAU)
      return pose({
        sy: 1 + b * 0.055 + s * 0.018,
        sx: 1 - b * 0.045,
        cy: -b * 0.03,
        eyeH: 0.37,
      })
    },
  },

  sleep: {
    duration: 3.6,
    morph: 0.55,
    hold: true,
    gaze: false,
    pose: (t) => {
      const b = Math.sin(cycle(t, 3.6) * TAU)
      const dots = [0, 1, 2].map((i) => {
        const p = cycle(t + i * 0.5, 1.5)
        return {
          x: 0.52 + p * 0.5,
          y: -0.4 - p * 0.8,
          r: 0.075,
          alpha: hump(p) * 0.85,
          ink: true,
        }
      })
      return pose({
        sy: 0.62 + b * 0.05,
        sx: 1.18,
        cy: 0.2,
        openL: 0.05,
        openR: 0.05,
        eyeY: 0.06,
        dots,
      })
    },
  },

  /* ---------------- one-shot reactions ---------------- */

  /** Eyes arc upward — the ⌒ ⌒ squint — and the body hops. */
  happy: {
    duration: 1.15,
    morph: 0.22,
    gaze: false,
    pose: (t) => {
      const hop = Math.sin(clamp01(t / 0.6) * Math.PI)
      return pose({
        cy: -0.11 * hop,
        sy: 1 + 0.05 * hop,
        sx: 1 - 0.04 * hop,
        eyeY: -0.02,
        eyeH: 0.3,
        split: 0.32,
        arc: 1,
        arcDir: 1,
      })
    },
  },

  /** The mirror of `happy`: the arcs invert and the body sinks. */
  sad: {
    duration: 1.4,
    morph: 0.3,
    gaze: false,
    pose: () =>
      pose({
        cy: 0.07,
        sy: 0.94,
        sx: 1.06,
        eyeY: 0.12,
        eyeH: 0.26,
        split: 0.3,
        pitch: 14,
        arc: 1,
        arcDir: -1,
      }),
  },

  wink: {
    duration: 0.75,
    morph: 0.16,
    gaze: true,
    pose: (t) => {
      const k = hump(t / 0.75)
      return pose({ openR: 1 - k * 0.96, openL: 1 - k * 0.14, roll: -8 * k, cy: -0.03 * k })
    },
  },

  /** Both eyes dip — a nod of acknowledgement small enough to use anywhere. */
  blink: {
    duration: 0.42,
    morph: 0.1,
    gaze: true,
    pose: (t) => {
      const k = hump(t / 0.42)
      return pose({ openL: 1 - k * 0.94, openR: 1 - k * 0.94 })
    },
  },

  wide: {
    duration: 0.95,
    morph: 0.14,
    gaze: true,
    pose: (t) => {
      const k = hump(t / 0.95)
      return pose({
        scale: 1 + 0.055 * k,
        cy: -0.045 * k,
        split: 0.325,
        eyeW: 0.275 + 0.05 * k,
        eyeH: 0.5 + 0.09 * k,
      })
    },
  },

  nod: {
    duration: 0.72,
    morph: 0.14,
    gaze: true,
    pose: (t) => {
      const decay = 1 - clamp01(t / 0.72)
      return pose({
        cy: -0.075 * Math.sin(cycle(t, 0.36) * TAU) * decay,
        pitch: 10 * Math.sin(cycle(t, 0.36) * TAU) * decay,
      })
    },
  },

  /** Something went wrong: the body turns into a rounded triangle warning. */
  alert: {
    duration: 1.7,
    morph: 0.3,
    gaze: false,
    pose: (t) => {
      const shake = Math.sin(t * 26) * 0.035 * (1 - clamp01(t / 0.7))
      return pose({
        shape: SHAPES.triangle,
        rot: shake,
        cy: -0.04,
        eyeAlpha: 0,
        // An exclamation mark, stacked from circles: bar, bar, point.
        // The first two overlap into a bar; the third is the point below it.
        dots: [
          { x: 0, y: 0.04, r: 0.1, alpha: 1 },
          { x: 0, y: 0.17, r: 0.1, alpha: 1 },
          { x: 0, y: 0.45, r: 0.1, alpha: 1 },
        ],
      })
    },
  },

  /** Entrance: scales up past its size and settles, then winks. */
  greet: {
    duration: 1.1,
    morph: 0.12,
    gaze: false,
    pose: (t) => {
      const k = ease.outBack(clamp01(t / 0.52))
      const w = hump(clamp01((t - 0.5) / 0.5))
      return pose({
        scale: 0.42 + 0.58 * k,
        roll: 14 * (1 - k) - 7 * w,
        openR: 1 - w * 0.94,
        eyeAlpha: clamp01(t / 0.3),
      })
    },
  },

  /** Punch of scale with particles thrown outward — used on send and on tap. */
  burst: {
    duration: 0.9,
    morph: 0.1,
    gaze: true,
    pose: (t) => {
      const k = clamp01(t / 0.9)
      const punch = Math.sin(clamp01(t / 0.24) * Math.PI)
      const spread = 1.1 + ease.outCubic(k) * 0.8
      const dots = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * TAU - Math.PI / 2
        return {
          x: Math.cos(a) * spread,
          y: Math.sin(a) * spread,
          r: 0.095 * (1 - k),
          alpha: 1 - k,
          ink: true,
        }
      })
      return pose({
        scale: 1 + 0.13 * punch,
        sy: 1 - 0.06 * punch,
        eyeH: 0.42 + 0.1 * punch,
        dots,
      })
    },
  },
}

export const DEFAULT_STATE = 'idle'

export function getState(id) {
  return STATES[id] ?? STATES[DEFAULT_STATE]
}

export const STATE_IDS = Object.keys(STATES)
