import { cn } from '../../lib/utils.js'

/** Square icon button used across the top bar, composer and message rows. */
export function IconButton({
  icon: Icon,
  label,
  onClick,
  active = false,
  disabled = false,
  size = 18,
  tone = 'default', // 'default' | 'danger' | 'accent'
  className,
  ...rest
}) {
  const tones = {
    default: 'text-fg-muted hover:text-fg hover:bg-surface-strong',
    accent: 'text-accent hover:bg-accent-soft',
    danger: 'text-fg-muted hover:text-danger hover:bg-danger/10',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      className={cn(
        'inline-grid place-items-center rounded-xl p-2 transition-all duration-200',
        'disabled:opacity-40 disabled:pointer-events-none active:scale-95',
        active ? 'text-accent bg-accent-soft' : tones[tone],
        className,
      )}
      {...rest}
    >
      <Icon size={size} strokeWidth={1.9} />
    </button>
  )
}

/** Pill switch for settings rows. */
export function Toggle({ checked, onChange, label, id }) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 border',
        checked ? 'border-transparent' : 'border-line bg-surface-strong',
      )}
      style={
        checked
          ? { background: 'linear-gradient(120deg, var(--accent), var(--accent-2))' }
          : undefined
      }
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm',
          'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          checked ? 'translate-x-5' : 'translate-x-0',
        )}
      />
    </button>
  )
}

/** Settings row: label + description on the left, control on the right. */
export function SettingRow({ title, hint, children, htmlFor }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3.5">
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="block text-sm font-medium">
          {title}
        </label>
        {hint && <p className="mt-0.5 text-xs text-fg-muted leading-relaxed">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

/** Segmented control (Dark / Light / System). */
export function Segmented({ value, onChange, options, label }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-xl bg-surface-strong border border-line p-0.5"
    >
      {options.map((opt) => {
        const selected = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-medium transition-all',
              selected
                ? 'bg-accent text-white shadow-[0_2px_12px_-2px_var(--accent)]'
                : 'text-fg-muted hover:text-fg',
            )}
          >
            {opt.icon && <opt.icon size={13} strokeWidth={2} />}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

/** Primary gradient button. */
export function PrimaryButton({ children, className, ...rest }) {
  return (
    <button
      type="button"
      className={cn(
        'relative inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5',
        'text-sm font-semibold text-white transition-all duration-200',
        'shadow-[0_6px_24px_-8px_var(--accent)] hover:shadow-[0_10px_30px_-8px_var(--accent)]',
        'hover:-translate-y-px active:translate-y-0 disabled:opacity-50 disabled:pointer-events-none',
        className,
      )}
      style={{ background: 'linear-gradient(120deg, var(--accent), var(--accent-2))' }}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Neutral, glassy secondary button. */
export function GhostButton({ children, className, ...rest }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5',
        'text-sm font-medium text-fg-muted hover:text-fg',
        'bg-surface-strong border border-line hover:border-line-strong',
        'transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
