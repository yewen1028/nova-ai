import { BloubMark } from '../bloub/Bloub.jsx'

export function TypingIndicator() {
  return (
    <div className="flex gap-3 animate-fade" role="status" aria-live="polite">
      <BloubMark size={26} className="mt-0.5 text-ink" blink={false} />
      <div className="flex items-center gap-2.5 pt-1">
        <span className="flex items-center gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-ink"
              style={{
                animation: 'nova-dot 1.25s ease-in-out infinite',
                animationDelay: `${i * 0.15}s`,
              }}
            />
          ))}
        </span>
        <span className="sweep label">Thinking</span>
      </div>
    </div>
  )
}
