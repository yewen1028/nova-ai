import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn } from '../../lib/utils.js'

export const MODELS = [
  { id: 'nova', name: 'Nova', tagline: 'Balanced quality and speed' },
  { id: 'fast', name: 'Fast', tagline: 'Lowest latency replies' },
  { id: 'creative', name: 'Creative', tagline: 'Looser, more expressive' },
  { id: 'reasoning', name: 'Reasoning', tagline: 'Thinks longer on hard problems' },
]

/** Plain-text menu under the composer. Deliberately unstyled to near-nothing. */
export function ModelSelector({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { react } = useBloub()
  const current = MODELS.find((m) => m.id === value) ?? MODELS[0]

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!open) react('wide')
          setOpen((o) => !o)
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="label inline-flex items-center gap-1 rounded px-1 py-0.5 text-fg-subtle transition-colors hover:text-fg"
      >
        {current.name}
        <ChevronDown
          size={12}
          strokeWidth={2}
          className={cn('transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Model"
          className="absolute bottom-full left-0 z-30 mb-2 w-60 animate-pop rounded-lg border border-line-strong bg-paper p-1 shadow-[var(--shadow-lg)]"
        >
          {MODELS.map((m) => {
            const selected = m.id === value
            return (
              <button
                key={m.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  react('nod')
                  onChange(m.id)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full items-start gap-2.5 rounded px-2.5 py-2 text-left transition-colors',
                  selected ? 'bg-surface-strong' : 'hover:bg-surface',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{m.name}</span>
                  <span className="block text-[11.5px] leading-snug text-fg-muted">
                    {m.tagline}
                  </span>
                </span>
                {selected && <Check size={14} strokeWidth={2} className="mt-0.5 shrink-0" />}
              </button>
            )
          })}
          <p className="px-2.5 pb-1 pt-2 text-[11px] leading-relaxed text-fg-subtle">
            Presets are a UI demo — requests use the model set in your environment.
          </p>
        </div>
      )}
    </div>
  )
}
