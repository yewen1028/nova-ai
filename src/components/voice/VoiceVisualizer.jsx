import { cn } from '../../lib/utils.js'

const BARS = [0.35, 0.6, 0.9, 0.55, 1, 0.7, 0.42, 0.85, 0.5, 0.75, 0.38, 0.62]

/**
 * Decorative waveform. CSS-driven on purpose — it signals "audio is flowing"
 * without opening a second microphone stream alongside SpeechRecognition.
 */
export function VoiceVisualizer({ active, bars = 12, height = 24, className }) {
  return (
    <div
      className={cn('flex items-center justify-center gap-[3px]', className)}
      style={{ height }}
      aria-hidden="true"
    >
      {BARS.slice(0, bars).map((h, i) => (
        <span
          key={i}
          className="w-[2px] origin-center rounded-full bg-current"
          style={{
            height: `${Math.round(h * height)}px`,
            transform: active ? undefined : 'scaleY(0.15)',
            opacity: active ? 1 : 0.4,
            transition: 'transform 240ms ease, opacity 240ms ease',
            animation: active
              ? `nova-bar ${0.68 + (i % 5) * 0.13}s ease-in-out ${i * 0.06}s infinite`
              : 'none',
          }}
        />
      ))}
    </div>
  )
}
