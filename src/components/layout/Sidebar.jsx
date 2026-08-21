import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import { OrbMark } from '../ui/Orb.jsx'
import { cn } from '../../lib/utils.js'

const DAY = 86_400_000

function groupConversations(list) {
  const now = Date.now()
  const groups = { Today: [], Yesterday: [], 'Previous 7 days': [], Earlier: [] }
  for (const c of list) {
    const age = now - (c.updatedAt || c.createdAt || now)
    if (age < DAY) groups.Today.push(c)
    else if (age < DAY * 2) groups.Yesterday.push(c)
    else if (age < DAY * 7) groups['Previous 7 days'].push(c)
    else groups.Earlier.push(c)
  }
  return Object.entries(groups).filter(([, items]) => items.length > 0)
}

export function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onOpenSettings,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  theme,
  onToggleTheme,
  apiConnected,
}) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const sorted = [...conversations].sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0),
    )
    if (!q) return sorted
    return sorted.filter((c) => c.title.toLowerCase().includes(q))
  }, [conversations, query])

  const groups = useMemo(() => groupConversations(filtered), [filtered])

  return (
    <>
      {/* mobile scrim */}
      <div
        onClick={onCloseMobile}
        className={cn(
          'fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300',
          mobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
        aria-hidden="true"
      />

      <aside
        className={cn(
          'fixed lg:relative inset-y-0 left-0 z-40 flex flex-col shrink-0',
          'glass border-r border-line lg:rounded-r-3xl',
          'transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          collapsed ? 'lg:w-[76px]' : 'lg:w-[276px]',
          'w-[280px] max-w-[85vw]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
        aria-label="Conversations"
      >
        {/* branding */}
        <div className="flex items-center gap-3 px-4 h-16 shrink-0">
          <OrbMark size={34} />
          {!collapsed && (
            <div className="min-w-0 flex-1 animate-fade">
              <p className="text-[15px] font-semibold tracking-tight leading-none">NOVA AI</p>
              <p className="mt-1 text-[11px] text-fg-subtle leading-none">
                Intelligent assistant
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="lg:hidden p-2 -mr-1 rounded-xl text-fg-muted hover:text-fg hover:bg-surface-strong transition"
          >
            <X size={18} />
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'hidden lg:grid place-items-center p-1.5 rounded-lg text-fg-subtle',
              'hover:text-fg hover:bg-surface-strong transition',
              collapsed && 'mx-auto',
            )}
          >
            <ChevronLeft
              size={16}
              className={cn('transition-transform duration-300', collapsed && 'rotate-180')}
            />
          </button>
        </div>

        {/* new chat */}
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={onNew}
            title="New chat"
            className={cn(
              'group relative w-full flex items-center gap-2.5 rounded-2xl',
              'px-3.5 py-3 text-sm font-semibold text-white overflow-hidden',
              'transition-all duration-200 hover:-translate-y-px active:translate-y-0',
              'shadow-[0_8px_28px_-12px_var(--accent)]',
              collapsed && 'justify-center px-0',
            )}
            style={{ background: 'linear-gradient(120deg, var(--accent), var(--accent-2))' }}
          >
            <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white/12" />
            <Plus size={17} strokeWidth={2.4} className="relative shrink-0" />
            {!collapsed && <span className="relative">New Chat</span>}
          </button>
        </div>

        {/* search */}
        {!collapsed && (
          <div className="px-3 pb-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chats"
                aria-label="Search conversations"
                className={cn(
                  'w-full rounded-xl bg-surface-strong border border-line',
                  'pl-9 pr-3 py-2 text-[13px] placeholder:text-fg-subtle',
                  'outline-none focus:border-accent/60 transition',
                )}
              />
            </div>
          </div>
        )}

        {/* history */}
        <nav className="flex-1 overflow-y-auto scroll-thin px-3 pb-2 min-h-0">
          {groups.length === 0 && !collapsed && (
            <p className="px-2 py-6 text-xs text-fg-subtle text-center">No conversations found.</p>
          )}
          {groups.map(([label, items]) => (
            <div key={label} className="mb-3">
              {!collapsed && (
                <p className="px-2.5 pt-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                  {label}
                </p>
              )}
              <ul className="space-y-0.5">
                {items.map((c) => {
                  const isActive = c.id === activeId
                  return (
                    <li key={c.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => onSelect(c.id)}
                        title={c.title}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2.5',
                          'text-[13px] text-left transition-all duration-200',
                          collapsed && 'justify-center px-0',
                          isActive
                            ? 'bg-accent-soft text-fg'
                            : 'text-fg-muted hover:text-fg hover:bg-surface-strong',
                        )}
                      >
                        {isActive && !collapsed && (
                          <span
                            className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full"
                            style={{ background: 'var(--accent)' }}
                          />
                        )}
                        <MessageSquare
                          size={15}
                          strokeWidth={1.9}
                          className={cn('shrink-0', isActive && 'text-accent')}
                        />
                        {!collapsed && (
                          <span className="truncate flex-1 pr-5">{c.title}</span>
                        )}
                      </button>
                      {!collapsed && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onDelete(c.id)
                          }}
                          aria-label={`Delete ${c.title}`}
                          className={cn(
                            'absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg',
                            'text-fg-subtle hover:text-danger hover:bg-danger/10',
                            'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                            'transition-opacity duration-150',
                          )}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* footer */}
        <div className="border-t border-line px-3 py-3 space-y-1 shrink-0">
          <FooterButton
            icon={Settings}
            label="Settings"
            collapsed={collapsed}
            onClick={onOpenSettings}
          />
          <FooterButton
            icon={theme === 'dark' ? Sun : Moon}
            label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            collapsed={collapsed}
            onClick={onToggleTheme}
          />

          <div
            className={cn(
              'mt-2 flex items-center gap-2.5 rounded-xl px-2 py-2',
              'bg-surface-strong border border-line',
              collapsed && 'justify-center px-0 border-transparent bg-transparent',
            )}
          >
            <span className="relative shrink-0">
              <span
                className="grid place-items-center h-8 w-8 rounded-full text-[11px] font-bold text-white"
                style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}
              >
                YO
              </span>
              <span
                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2"
                style={{
                  background: apiConnected ? 'var(--success)' : 'var(--fg-subtle)',
                  borderColor: 'var(--surface-solid)',
                }}
                title={apiConnected ? 'API connected' : 'Demo mode'}
              />
            </span>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium truncate leading-tight">Your Profile</p>
                <p className="text-[11px] text-fg-subtle truncate leading-tight">
                  {apiConnected ? 'Pro plan' : 'Demo mode'}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}

function FooterButton({ icon: Icon, label, collapsed, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={cn(
        'w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[13px]',
        'text-fg-muted hover:text-fg hover:bg-surface-strong transition-all duration-200',
        collapsed && 'justify-center px-0',
      )}
    >
      <Icon size={16} strokeWidth={1.9} className="shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  )
}
