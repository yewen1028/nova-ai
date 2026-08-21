import { ArrowUpRight } from 'lucide-react'
import { cn } from '../../lib/utils.js'

/**
 * Spotlight card: a gradient border that lights up on hover plus a
 * pointer-tracked radial highlight.
 */
export function SuggestionCard({ icon: Icon, label, prompt, onClick, index = 0 }) {
  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  return (
    <button
      type="button"
      onClick={() => onClick(prompt)}
      onPointerMove={onMove}
      className={cn(
        'group relative overflow-hidden text-left rounded-2xl p-4 sm:p-5',
        'glass border border-line hover:border-line-strong',
        'transition-all duration-300 hover:-translate-y-1',
        'hover:shadow-[0_18px_40px_-24px_var(--accent)] animate-rise',
      )}
      style={{ animationDelay: `${120 + index * 70}ms` }}
    >
      {/* pointer spotlight */}
      <span
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(220px circle at var(--mx, 50%) var(--my, 50%), var(--accent-soft), transparent 70%)',
        }}
      />

      <span className="relative flex items-start gap-3">
        <span
          className="grid place-items-center h-9 w-9 shrink-0 rounded-xl border border-line transition-colors duration-300 group-hover:border-accent/40"
          style={{ background: 'var(--accent-soft)' }}
        >
          <Icon size={16} strokeWidth={1.9} className="text-accent" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold">
            {label}
            <ArrowUpRight
              size={13}
              className="text-fg-subtle opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300"
            />
          </span>
          <span className="mt-1 block text-[13px] text-fg-muted leading-snug">{prompt}</span>
        </span>
      </span>
    </button>
  )
}
