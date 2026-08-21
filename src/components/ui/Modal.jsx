import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils.js'

/**
 * Accessible modal: portal, Escape to close, backdrop click, focus trap,
 * and focus restored to the trigger on close.
 */
export function Modal({ open, onClose, title, description, children, className, size = 'md' }) {
  const panelRef = useRef(null)
  const restoreRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    restoreRef.current = document.activeElement

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose?.()
        return
      }
      if (e.key !== 'Tab') return
      const focusable = panelRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    const t = setTimeout(() => {
      const target = panelRef.current?.querySelector('[data-autofocus]') || panelRef.current
      target?.focus?.()
    }, 30)

    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      clearTimeout(t)
      restoreRef.current?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  const width = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', full: 'max-w-none' }[size]

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-md animate-fade cursor-default"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          'relative w-full glass-strong border border-line rounded-t-3xl sm:rounded-3xl shadow-[var(--shadow-lg)]',
          'animate-pop max-h-[92vh] flex flex-col outline-none',
          width,
          className,
        )}
      >
        {title && (
          <header className="flex items-start gap-4 px-6 pt-6 pb-4 border-b border-line">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
              {description && (
                <p className="mt-1 text-sm text-fg-muted leading-relaxed">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 -mt-1 -mr-1 rounded-xl text-fg-muted hover:text-fg hover:bg-surface-strong transition"
            >
              <X size={18} />
            </button>
          </header>
        )}
        <div className="overflow-y-auto scroll-thin px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
