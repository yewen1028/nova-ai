import { useMemo, useRef, useState } from 'react'
import { PenLine, Search, Trash2 } from 'lucide-react'
import { Modal } from '../ui/Modal.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { cn, formatRelative } from '../../lib/utils.js'

/**
 * Conversation history, on demand.
 *
 * This is what replaced the sidebar: the same affordances, but they only take
 * up space in the moment the user actually wants them.
 */
export function HistorySheet({ open, onClose, conversations, activeId, onSelect, onNew, onDelete }) {
  const [query, setQuery] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const deleteTimer = useRef(0)
  const { react } = useBloub()

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
    if (!q) return sorted
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content?.toLowerCase().includes(q)),
    )
  }, [conversations, query])

  const requestDelete = (id) => {
    if (pendingDelete !== id) {
      setPendingDelete(id)
      clearTimeout(deleteTimer.current)
      deleteTimer.current = setTimeout(() => setPendingDelete(null), 3500)
      react('wide')
      return
    }
    clearTimeout(deleteTimer.current)
    setPendingDelete(null)
    react('sad')
    onDelete(id)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="History"
      description={`${conversations.length} conversation${conversations.length === 1 ? '' : 's'} stored in this browser.`}
      size="lg"
      className="sm:max-h-[80dvh]"
    >
      <div className="flex items-center gap-2.5 border-b border-line pb-3">
        <Search size={15} strokeWidth={1.8} className="shrink-0 text-fg-subtle" />
        <input
          data-autofocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-fg-subtle"
        />
        <button
          type="button"
          onClick={() => {
            react('greet')
            onNew()
            onClose()
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:text-fg hover:border-line-strong"
        >
          <PenLine size={13} strokeWidth={1.8} />
          New
        </button>
      </div>

      {results.length === 0 ? (
        <p className="py-12 text-center text-sm text-fg-subtle">
          {query ? `Nothing matches “${query}”.` : 'No conversations yet.'}
        </p>
      ) : (
        <ul className="-mx-2 mt-1">
          {results.map((c) => {
            const active = c.id === activeId
            const armed = pendingDelete === c.id
            const preview = c.messages[c.messages.length - 1]?.content?.replace(/\s+/g, ' ').trim()

            return (
              <li key={c.id} className="group relative flex items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    react('nod')
                    onSelect(c.id)
                    onClose()
                  }}
                  className={cn(
                    'min-w-0 flex-1 rounded-md px-2 py-2.5 text-left transition-colors',
                    active ? 'bg-surface-strong' : 'hover:bg-surface',
                  )}
                >
                  <span className="flex items-baseline gap-3">
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate text-[13.5px]',
                        active ? 'font-medium text-fg' : 'text-fg',
                      )}
                    >
                      {c.title}
                    </span>
                    <span className="label shrink-0 text-fg-subtle">
                      {formatRelative(c.updatedAt)}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-fg-subtle">
                    {preview || 'Empty conversation'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => requestDelete(c.id)}
                  aria-label={armed ? `Confirm delete ${c.title}` : `Delete ${c.title}`}
                  className={cn(
                    'my-1 ml-1 grid w-9 shrink-0 place-items-center rounded-md transition-all',
                    armed
                      ? 'invert-block opacity-100'
                      : 'text-fg-subtle opacity-0 hover:text-fg hover:bg-surface-strong group-hover:opacity-100 focus-visible:opacity-100',
                  )}
                >
                  <Trash2 size={14} strokeWidth={1.8} />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {pendingDelete && (
        <p className="mt-3 label text-fg-subtle">Press delete again to confirm</p>
      )}
    </Modal>
  )
}
