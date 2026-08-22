/**
 * Silhouette library for the bloub mascot.
 *
 * Every shape is a polar sample of the same length, so two shapes can be
 * cross-faded by lerping the arrays element-wise. Samples start at angle 0
 * (3 o'clock) and run clockwise in SVG space (y grows downward).
 *
 * Shapes are isotropic on purpose — stretching lives in the pose (`sx`/`sy`)
 * so a squash can be animated without rebuilding the silhouette.
 */

export const SAMPLES = 48
const TAU = Math.PI * 2

/** Scale a sample set so its widest radius is exactly 1. */
function normalize(radii) {
  let max = 0
  for (const r of radii) if (r > max) max = r
  if (!max) return radii
  return radii.map((r) => r / max)
}

function build(fn) {
  const out = new Array(SAMPLES)
  for (let i = 0; i < SAMPLES; i++) out[i] = fn((i / SAMPLES) * TAU, i)
  return normalize(out)
}

/** |x|^n + |y|^n = 1. n=2 is a circle, n≈4.2 is the classic squircle. */
export function superellipse(n) {
  return build((a) => {
    const c = Math.abs(Math.cos(a))
    const s = Math.abs(Math.sin(a))
    return (c ** n + s ** n) ** (-1 / n)
  })
}

/**
 * Regular polygon, rounded back toward a circle by `round` (0 = sharp,
 * 1 = circle). `turn` rotates the shape so a flat edge or a vertex can face up.
 */
export function polygon(sides, round = 0.3, turn = 0) {
  const seg = TAU / sides
  const apothem = Math.cos(Math.PI / sides)
  return build((a) => {
    const local = ((a + turn) % seg + seg) % seg
    const sharp = apothem / Math.cos(local - seg / 2)
    return sharp * (1 - round) + round
  })
}

/** Circle with two low-frequency lobes — reads as hand-drawn, not machined. */
function pebble() {
  return build((a) => 1 + 0.062 * Math.sin(3 * a + 1.1) + 0.038 * Math.cos(2 * a - 0.4))
}

/** Narrow at the top, heavy at the bottom. */
function egg() {
  return build((a) => {
    const base = 1 / Math.hypot(Math.cos(a) / 0.9, Math.sin(a) / 1)
    return base * (1 + 0.14 * Math.sin(a))
  })
}

/** Teardrop: a point at the top, full and round below. */
function droplet() {
  return build((a) => {
    // `up` peaks at the top of the shape (angle -90°).
    const up = Math.max(0, -Math.sin(a))
    return 1 + 0.42 * up ** 6 - 0.1 * up
  })
}

export const SHAPES = {
  circle: build(() => 1),
  squircle: superellipse(4.2),
  pebble: pebble(),
  egg: egg(),
  hexagon: polygon(6, 0.34, 0),
  // Apex up: this is the warning triangle the `alert` state turns into.
  triangle: polygon(3, 0.4, Math.PI / 2),
  droplet: droplet(),
}

export const BASE_SHAPE = SHAPES.squircle
