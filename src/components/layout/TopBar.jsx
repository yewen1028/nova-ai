import { useEffect, useRef, useState } from 'react'
import {
  AudioLines,
  Check,
  ChevronDown,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Zap,
  Brain,
  Palette,
} from 'lucide-react'
import { IconButton } from '../ui/Controls.jsx'
import { cn } from '../../lib/utils.js'

export const MODELS = [
  {
    id: 'nova',
    name: 'NOVA AI',
    tagline: 'Balanced quality and speed',
    icon: Sparkles,
  },
  { id: 'fast', name: 'Fast', tagline: 'Lowest latency replies', icon: Zap },
  { id: 'creative', name: 'Creative', tagline: 'Looser, more expressive', icon: Palette },
  { id: 'reasoning', name: 'Reasoning', tagline: 'Thinks longer on hard problems', icon: Brain },
]

export function TopBar({
  title,
  model,
  onModelChange,
  onOpenMenu,
  onNewChat,
  onOpenSettings,
  onOpenVoiceMode,
  apiConnected,
}) {
  return (
    <header
      className={cn(
        'relative z-20 shrink-0 h-16 flex items-center gap-2 px-3 sm:px-5',
        'glass border-b border-line',
      )}
    >
      <IconButton
        icon={Menu}
        label="Open menu"
        onClick={onOpenMenu}
        className="lg:hidden"
      />

      <div className="min-w-0 flex-1 flex items-center gap-3">
        <h1 className="truncate text-[15px] font-semibold tracking-tight">{title}</h1>
        <span
          className={cn(
            'hidden sm:inline-flex items-center gap-1.5 shrink-0 rounded-full',
            'px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider',
            'border border-line bg-surface-strong',
            apiConnected ? 'text-success' : 'text-fg-subtle',
          )}
          title={apiConnected ? 'Connected to the AI API' : 'No API key configured — mock replies'}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: apiConnected ? 'var(--success)' : 'var(--fg-subtle)' }}
          />
          {apiConnected ? 'Connected' : 'Demo'}
        </span>
      </div>

      <ModelSelector value={model} onChange={onModelChange} />

      <div className="flex items-center gap-0.5">
        <IconButton
          icon={AudioLines}
          label="Voice mode"
          onClick={onOpenVoiceMode}
          tone="accent"
        />
        <IconButton
          icon={Plus}
          label="New chat"
          onClick={onNewChat}
          className="hidden! sm:inline-grid!"
        />
        <IconButton
          icon={Settings}
          label="Settings"
          onClick={onOpenSettings}
          className="hidden! sm:inline-grid!"
        />
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Your profile"
          className="ml-1 grid place-items-center h-9 w-9 rounded-full text-[11px] font-bold text-white transition hover:scale-105 active:scale-95"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}
        >
          YO
        </button>
      </div>
    </header>
  )
}

function ModelSelector({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const current = MODELS.find((m) => m.id === value) ?? MODELS[0]
  const Icon = current.icon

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
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex items-center gap-2 rounded-xl px-2.5 sm:px-3 py-2',
          'text-[13px] font-medium bg-surface-strong border border-line',
          'hover:border-line-strong transition-all duration-200',
        )}
      >
        <Icon size={15} strokeWidth={2} className="text-accent shrink-0" />
        <span className="hidden sm:inline">{current.name}</span>
        <ChevronDown
          size={14}
          className={cn('text-fg-subtle transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Model"
          className={cn(
            'absolute right-0 top-full mt-2 w-64 p-1.5 z-30',
            'glass-strong border border-line rounded-2xl shadow-[var(--shadow-lg)] animate-pop',
          )}
        >
          {MODELS.map((m) => {
            const MIcon = m.icon
            const selected = m.id === value
            return (
              <button
                key={m.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(m.id)
                  setOpen(false)
                }}
                className={cn(
                  'w-full flex items-start gap-3 rounded-xl px-3 py-2.5 text-left',
                  'transition-colors duration-150',
                  selected ? 'bg-accent-soft' : 'hover:bg-surface-strong',
                )}
              >
                <MIcon size={16} strokeWidth={1.9} className="mt-0.5 text-accent shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{m.name}</span>
                  <span className="block text-[11px] text-fg-muted leading-snug">
                    {m.tagline}
                  </span>
                </span>
                {selected && <Check size={15} className="mt-0.5 text-accent shrink-0" />}
              </button>
            )
          })}
          <p className="px-3 pt-2 pb-1 text-[10px] text-fg-subtle leading-relaxed">
            Presets are a UI demo — all requests use the model set in your environment.
          </p>
        </div>
      )}
    </div>
  )
}
