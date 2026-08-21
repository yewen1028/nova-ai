import { cn } from '../../lib/utils.js'

const BARS = [0.35, 0.6, 0.9, 0.55, 1, 0.7, 0.42, 0.85, 0.5, 0.75, 0.38, 0.62]

/**
 * Decorative waveform. Purely CSS-driven — it signals "audio is flowing"
 * without opening a second microphone stream alongside SpeechRecognition.
 */
export function VoiceVisualizer({ active, bars = 12, height = 28, className, tone = 'accent' }) {
  const set = BARS.slice(0, bars)
  return (
    <div
      className={cn('flex items-center justify-center gap-[3px]', className)}
      style={{ height }}
      aria-hidden="true"
    >
      {set.map((h, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full origin-center"
          style={{
            height: `${Math.round(h * height)}px`,
            background:
              tone === 'accent'
                ? 'linear-gradient(180deg, var(--accent), var(--accent-2))'
                : 'currentColor',
            transform: active ? undefined : 'scaleY(0.18)',
            opacity: active ? 1 : 0.45,
            transition: 'transform 260ms ease, opacity 260ms ease',
            animation: active
              ? `nova-bar ${0.7 + (i % 5) * 0.14}s ease-in-out ${i * 0.06}s infinite`
              : 'none',
          }}
        />
      ))}
    </div>
  )
}
