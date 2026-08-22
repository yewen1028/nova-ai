import { AudioLines, History, Moon, PenLine, SlidersHorizontal, Sun } from 'lucide-react'
import { IconButton } from '../ui/Controls.jsx'
import { Bloub } from '../bloub/Bloub.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn } from '../../lib/utils.js'

/**
 * A single hairline rule across the top. No sidebar, no chrome — the header
 * carries the mascot, the current chat's name, and five verbs.
 */
export function HeaderBar({
  title,
  onOpenHistory,
  onNewChat,
  onOpenSettings,
  onOpenVoiceMode,
  onToggleTheme,
  theme,
  apiConnected,
}) {
  const { state, react } = useBloub()

  return (
    <header className="relative z-20 shrink-0 h-14 border-b border-line bg-paper">
      <div className="mx-auto flex h-full max-w-5xl items-center gap-3 px-3 sm:px-5">
        <button
          type="button"
          onClick={() => react('burst')}
          onPointerEnter={() => react('wide')}
          aria-label="NOVA"
          className="group flex items-center gap-2.5 rounded-md pr-1 -ml-1 pl-1 py-1 transition-colors hover:bg-surface"
        >
          <Bloub state={state} size={30} className="text-ink" />
          <span className="label leading-none">Nova</span>
        </button>

        <span
          className={cn(
            'label leading-none px-1.5 py-1 rounded border',
            apiConnected ? 'border-line text-fg-subtle' : 'border-line-strong text-fg',
          )}
          title={apiConnected ? 'Connected to the AI API' : 'No API key — replies are mocked'}
        >
          {apiConnected ? 'Live' : 'Demo'}
        </span>

        <h1 className="hidden md:block min-w-0 flex-1 truncate text-center text-[13px] text-fg-muted">
          {title}
        </h1>
        <div className="flex-1 md:hidden" />

        <div className="flex items-center gap-0.5">
          <IconButton
            icon={History}
            label="Chat history"
            onClick={onOpenHistory}
            reaction="wide"
          />
          <IconButton icon={PenLine} label="New chat" onClick={onNewChat} reaction="greet" />
          <IconButton
            icon={AudioLines}
            label="Voice mode"
            onClick={onOpenVoiceMode}
            reaction="wink"
          />
          <IconButton
            icon={theme === 'dark' ? Sun : Moon}
            label={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
            onClick={onToggleTheme}
            reaction="wink"
          />
          <IconButton
            icon={SlidersHorizontal}
            label="Settings"
            onClick={onOpenSettings}
            reaction="blink"
          />
        </div>
      </div>
    </header>
  )
}
