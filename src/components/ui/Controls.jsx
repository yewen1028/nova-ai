import { cn } from '../../lib/utils.js'
import { useBloub } from '../bloub/BloubContext.jsx'

/**
 * Every control in the app takes an optional `reaction`: the mascot's
 * response to that action. Wiring it here rather than at each call site is
 * what keeps the bloub reacting to *everything* without scattering handlers.
 */
function useReactive(reaction, onClick) {
  const { react } = useBloub()
  return (event) => {
    if (reaction) react(reaction)
    onClick?.(event)
  }
}

/** Square icon button — the app's default affordance. */
export function IconButton({
  icon: Icon,
  label,
  onClick,
  reaction = 'blink',
  active = false,
  disabled = false,
  size = 17,
  className,
  ...rest
}) {
  const handle = useReactive(reaction, onClick)
  return (
    <button
      type="button"
      onClick={handle}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      className={cn(
        'inline-grid place-items-center h-9 w-9 rounded-md',
        'transition-[background-color,color,transform] duration-150 active:scale-[0.94]',
        'disabled:opacity-35 disabled:pointer-events-none',
        active
          ? 'invert-block'
          : 'text-fg-muted hover:text-fg hover:bg-surface-strong',
        className,
      )}
      {...rest}
    >
      <Icon size={size} strokeWidth={1.75} />
    </button>
  )
}

/** Pill switch. The knob inverts rather than colouring in. */
export function Toggle({ checked, onChange, label, id, reaction = 'blink' }) {
  const { react } = useBloub()
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        react(checked ? 'blink' : reaction)
        onChange(!checked)
      }}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-200',
        checked ? 'invert-block border-ink' : 'bg-surface-strong border-line',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] left-[3px] h-[17px] w-[17px] rounded-full',
          'transition-transform duration-200 ease-[var(--ease-out)]',
          checked ? 'translate-x-5 bg-paper' : 'translate-x-0 bg-fg-subtle',
        )}
      />
    </button>
  )
}

/** Settings row: label and hint on the left, control on the right. */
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

/** Segmented control. The selected segment inverts. */
export function Segmented({ value, onChange, options, label }) {
  const { react } = useBloub()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-md border border-line p-0.5"
    >
      {options.map((opt) => {
        const selected = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              react('blink')
              onChange(opt.value)
            }}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] text-xs font-medium',
              'transition-colors duration-150',
              selected ? 'invert-block' : 'text-fg-muted hover:text-fg',
            )}
          >
            {opt.icon && <opt.icon size={13} strokeWidth={1.9} />}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

/** Solid inverted button — used once per view, at most. */
export function PrimaryButton({ children, className, onClick, reaction = 'nod', ...rest }) {
  const handle = useReactive(reaction, onClick)
  return (
    <button
      type="button"
      onClick={handle}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5',
        'invert-block text-sm font-medium',
        'transition-[opacity,transform] duration-150 hover:opacity-85 active:scale-[0.985]',
        'disabled:opacity-40 disabled:pointer-events-none',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Outlined button. */
export function GhostButton({ children, className, onClick, reaction = 'blink', ...rest }) {
  const handle = useReactive(reaction, onClick)
  return (
    <button
      type="button"
      onClick={handle}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5',
        'border border-line text-sm font-medium text-fg-muted',
        'transition-colors duration-150 hover:text-fg hover:border-line-strong hover:bg-surface',
        'disabled:opacity-40 disabled:pointer-events-none',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
