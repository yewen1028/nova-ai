/**
 * Ambient scene behind the whole app.
 *
 * Four fixed layers, all GPU-composited and pointer-events-none:
 *   1. base radial wash        2. drifting gradient blobs (parallax)
 *   3. faint grid              4. vignette + noise
 *
 * Everything is CSS — no canvas loop, no per-frame React work.
 */
export function Background() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* base wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 80% at 50% -10%, var(--bg-deep) 0%, var(--bg) 55%), var(--bg)',
        }}
      />

      {/* drifting blobs — each moves at a different parallax depth */}
      <div
        className="absolute rounded-full blur-[120px] animate-float"
        style={{
          width: '46vw',
          height: '46vw',
          minWidth: 380,
          minHeight: 380,
          top: '-12%',
          left: '-6%',
          background: `radial-gradient(circle, var(--blob-1) 0%, transparent 68%)`,
          transform:
            'translate3d(calc(var(--px, 0) * 34px), calc(var(--py, 0) * 24px), 0)',
          transition: 'transform 0.6s cubic-bezier(0.22,1,0.36,1)',
        }}
      />
      <div
        className="absolute rounded-full blur-[130px] animate-drift"
        style={{
          width: '40vw',
          height: '40vw',
          minWidth: 340,
          minHeight: 340,
          bottom: '-16%',
          right: '-8%',
          background: `radial-gradient(circle, var(--blob-2) 0%, transparent 70%)`,
          transform:
            'translate3d(calc(var(--px, 0) * -22px), calc(var(--py, 0) * -18px), 0)',
          transition: 'transform 0.6s cubic-bezier(0.22,1,0.36,1)',
        }}
      />
      <div
        className="absolute rounded-full blur-[110px] animate-float"
        style={{
          width: '30vw',
          height: '30vw',
          minWidth: 260,
          minHeight: 260,
          top: '38%',
          left: '46%',
          animationDelay: '-9s',
          background: `radial-gradient(circle, var(--blob-3) 0%, transparent 70%)`,
          transform:
            'translate3d(calc(var(--px, 0) * 14px), calc(var(--py, 0) * -12px), 0)',
          transition: 'transform 0.6s cubic-bezier(0.22,1,0.36,1)',
        }}
      />

      {/* grid */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)',
          backgroundSize: '58px 58px',
          maskImage:
            'radial-gradient(120% 90% at 50% 0%, black 15%, transparent 78%)',
          WebkitMaskImage:
            'radial-gradient(120% 90% at 50% 0%, black 15%, transparent 78%)',
          transform: 'translate3d(calc(var(--px, 0) * -8px), calc(var(--py, 0) * -6px), 0)',
          transition: 'transform 0.8s cubic-bezier(0.22,1,0.36,1)',
        }}
      />

      {/* floating motes */}
      <Motes />

      {/* vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(100% 100% at 50% 50%, transparent 55%, rgba(0,0,0,0.35) 100%)',
        }}
      />
    </div>
  )
}

const MOTES = [
  { l: 12, t: 22, s: 3, d: 0, dur: 19 },
  { l: 27, t: 68, s: 2, d: -4, dur: 24 },
  { l: 44, t: 14, s: 2.5, d: -9, dur: 21 },
  { l: 61, t: 52, s: 3.5, d: -2, dur: 27 },
  { l: 74, t: 28, s: 2, d: -13, dur: 23 },
  { l: 86, t: 74, s: 2.5, d: -6, dur: 25 },
  { l: 33, t: 88, s: 2, d: -16, dur: 20 },
  { l: 92, t: 40, s: 3, d: -11, dur: 28 },
]

function Motes() {
  return (
    <>
      {MOTES.map((m, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-float"
          style={{
            left: `${m.l}%`,
            top: `${m.t}%`,
            width: m.s,
            height: m.s,
            background: i % 2 ? 'var(--accent-2)' : 'var(--accent)',
            boxShadow: `0 0 ${m.s * 4}px ${i % 2 ? 'var(--accent-2)' : 'var(--accent)'}`,
            opacity: 0.5,
            animationDuration: `${m.dur}s`,
            animationDelay: `${m.d}s`,
          }}
        />
      ))}
    </>
  )
}
