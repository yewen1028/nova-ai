import { ArrowUpRight } from 'lucide-react'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn } from '../../lib/utils.js'

/**
 * A prompt starter. Numbered like an index entry rather than dressed up as a
 * card — hover inverts one hairline row, which is the whole interaction.
 */
export function SuggestionCard({ label, prompt, onClick, index = 0 }) {
  const { react } = useBloub()

  return (
    <button
      type="button"
      onClick={() => {
        react('burst')
        onClick(prompt)
      }}
      onPointerEnter={() => react('wide')}
      className={cn(
        'group flex w-full items-start gap-3 border-t border-line py-3.5 pr-1 text-left',
        'transition-colors duration-150 hover:bg-surface',
        'animate-rise',
      )}
      style={{ animationDelay: `${140 + index * 60}ms` }}
    >
      <span className="label mt-[3px] w-5 shrink-0 text-fg-subtle transition-colors group-hover:text-fg">
        {String(index + 1).padStart(2, '0')}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-medium">{label}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-fg-muted">{prompt}</span>
      </span>
      <ArrowUpRight
        size={15}
        strokeWidth={1.75}
        className="mt-0.5 shrink-0 -translate-x-1 text-fg-subtle opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:text-fg group-hover:opacity-100"
      />
    </button>
  )
}
