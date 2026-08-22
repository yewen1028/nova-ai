import { Bloub } from '../bloub/Bloub.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { SuggestionCard } from './SuggestionCard.jsx'

const SUGGESTIONS = [
  { label: 'Explain', prompt: 'Explain how neural networks actually learn' },
  { label: 'Write', prompt: 'Draft a one-page project proposal' },
  { label: 'Build', prompt: 'Build a React login page with validation' },
  { label: 'Brainstorm', prompt: 'Give me ten ideas for a weekend AI project' },
]

/** Empty state. The mascot is the hero and the only thing with any weight. */
export function WelcomeScreen({ onSuggestion, demoMode }) {
  const { state, react } = useBloub()

  return (
    <div className="flex w-full flex-col items-center py-10 text-center sm:py-14">
      <button
        type="button"
        onClick={() => react('burst')}
        onPointerEnter={() => react('wide')}
        aria-label="Say hello to Nova"
        className="rounded-full p-2 transition-transform duration-200 active:scale-95"
      >
        <Bloub state={state} size={168} className="text-ink" />
      </button>

      <h2 className="display mt-7 text-[30px] sm:text-[40px] animate-rise">
        What should we look at?
      </h2>
      <p
        className="mt-3 max-w-sm text-[14px] leading-relaxed text-fg-muted animate-rise"
        style={{ animationDelay: '70ms' }}
      >
        Type below, or press the waveform in the header to talk instead.
      </p>

      {demoMode && (
        <p
          className="label mt-5 inline-flex items-center gap-2 rounded border border-line px-2.5 py-1.5 text-fg-subtle animate-rise"
          style={{ animationDelay: '100ms' }}
        >
          Demo mode — replies are mocked until an API key is set
        </p>
      )}

      <div className="mt-10 w-full text-left sm:mt-12">
        <p className="label mb-1 text-fg-subtle">Starters</p>
        {SUGGESTIONS.map((s, i) => (
          <SuggestionCard key={s.label} {...s} index={i} onClick={onSuggestion} />
        ))}
        <div className="border-t border-line" />
      </div>
    </div>
  )
}
