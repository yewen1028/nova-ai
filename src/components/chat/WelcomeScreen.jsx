import { BookOpen, Code2, Lightbulb, PenLine } from 'lucide-react'
import { Orb } from '../ui/Orb.jsx'
import { SuggestionCard } from './SuggestionCard.jsx'

const SUGGESTIONS = [
  {
    icon: BookOpen,
    label: 'Explain something',
    prompt: 'Explain how neural networks work',
  },
  {
    icon: PenLine,
    label: 'Write something',
    prompt: 'Help me write a project proposal',
  },
  { icon: Code2, label: 'Code', prompt: 'Build a React login page' },
  {
    icon: Lightbulb,
    label: 'Brainstorm',
    prompt: 'Give me ideas for an AI project',
  },
]

export function WelcomeScreen({ onSuggestion, demoMode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-10 sm:py-16 flex flex-col items-center text-center">
      <Orb size={104} state="idle" parallax={16} className="mb-7 sm:mb-9" />

      <h2 className="text-[26px] sm:text-4xl font-semibold tracking-[-0.03em] leading-tight animate-rise">
        <span className="text-gradient">How can I help you today?</span>
      </h2>
      <p
        className="mt-3 max-w-md text-sm sm:text-[15px] text-fg-muted leading-relaxed animate-rise"
        style={{ animationDelay: '80ms' }}
      >
        Ask anything, explore ideas, or talk naturally with AI.
      </p>

      {demoMode && (
        <p
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface-strong px-3.5 py-1.5 text-[11px] text-fg-subtle animate-rise"
          style={{ animationDelay: '120ms' }}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--fg-subtle)' }} />
          Demo mode — responses are mocked until an API key is configured
        </p>
      )}

      <div className="mt-9 sm:mt-11 grid w-full gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map((s, i) => (
          <SuggestionCard key={s.label} {...s} index={i} onClick={onSuggestion} />
        ))}
      </div>
    </div>
  )
}
