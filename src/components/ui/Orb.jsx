import { cn } from '../../lib/utils.js'

/**
 * NOVA's signature orb. Pure CSS: a gradient core, a slow-rotating
 * conic halo, a breathing glow, and optional pulse rings.
 *
 * @param {'idle'|'listening'|'speaking'|'thinking'} state
 * @param {number} size  pixel diameter
 * @param {number} level 0→1 audio level, drives the reactive scale
 */
export function Orb({ state = 'idle', size = 120, level = 0, className, parallax = 0 }) {
  const active = state === 'listening' || state === 'speaking'
  const scale = 1 + (active ? level * 0.14 : 0)

  return (
    <div
      className={cn('relative grid place-items-center', className)}
      style={{
        width: size,
        height: size,
        transform: parallax
          ? `translate3d(calc(var(--px, 0) * ${parallax}px), calc(var(--py, 0) * ${parallax}px), 0)`
          : undefined,
        transition: 'transform 0.25s ease-out',
      }}
      aria-hidden="true"
    >
      {/* outward pulse rings while listening */}
      {state === 'listening' && (
        <>
          <span className="absolute inset-0 rounded-full border border-accent/50 animate-pulse-ring" />
          <span
            className="absolute inset-0 rounded-full border border-accent-2/40 animate-pulse-ring"
            style={{ animationDelay: '0.8s' }}
          />
        </>
      )}

      {/* ambient glow */}
      <div
        className="absolute rounded-full blur-2xl opacity-70"
        style={{
          inset: '-18%',
          background:
            'radial-gradient(circle at 50% 50%, var(--accent) 0%, transparent 62%)',
          animation: 'nova-drift 12s ease-in-out infinite',
        }}
      />

      {/* rotating conic halo */}
      <div
        className="absolute inset-0 rounded-full animate-spin-slow"
        style={{
          background:
            'conic-gradient(from 0deg, var(--accent), var(--accent-2), #ec4899, var(--accent))',
          filter: 'blur(10px)',
          opacity: state === 'thinking' ? 0.85 : 0.6,
        }}
      />

      {/* glass core */}
      <div
        className="relative rounded-full overflow-hidden"
        style={{
          width: '78%',
          height: '78%',
          transform: `scale(${scale})`,
          transition: 'transform 90ms linear',
          background:
            'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.14) 22%, rgba(10,10,22,0.85) 62%, rgba(6,6,14,0.96) 100%)',
          boxShadow:
            'inset 0 0 30px rgba(124,92,255,0.55), 0 0 50px -8px rgba(124,92,255,0.6)',
        }}
      >
        <div
          className="absolute inset-0 opacity-60 animate-float"
          style={{
            background:
              'radial-gradient(circle at 70% 75%, var(--accent-2) 0%, transparent 55%)',
          }}
        />
      </div>
    </div>
  )
}

/** Small static logo mark used in the sidebar / top bar. */
export function OrbMark({ size = 32, className }) {
  return (
    <span
      className={cn('relative inline-grid place-items-center rounded-xl shrink-0', className)}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
        boxShadow: '0 0 22px -6px var(--accent)',
      }}
      aria-hidden="true"
    >
      <span
        className="rounded-full"
        style={{
          width: size * 0.3,
          height: size * 0.3,
          background: 'var(--bg-deep)',
          boxShadow: 'inset 0 0 6px rgba(0,0,0,0.9)',
        }}
      />
    </span>
  )
}
