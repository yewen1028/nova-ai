import { OrbMark } from '../ui/Orb.jsx'

export function TypingIndicator() {
  return (
    <div className="flex gap-3 animate-fade" role="status" aria-live="polite">
      <div className="shrink-0 pt-0.5">
        <OrbMark size={30} />
      </div>
      <div className="flex items-center gap-3 pt-1">
        <span className="flex items-end gap-1 h-4">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: 'linear-gradient(120deg, var(--accent), var(--accent-2))',
                animation: 'nova-dot 1.3s ease-in-out infinite',
                animationDelay: `${i * 0.16}s`,
              }}
            />
          ))}
        </span>
        <span className="shimmer text-[13px] font-medium">NOVA is thinking…</span>
      </div>
    </div>
  )
}
