/**
 * App shell. One column, one hairline, everything centred — there is no
 * sidebar, so the conversation owns the full width of the reading measure.
 */
export function AppShell({ header, children }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-paper">
      {header}
      <main className="relative flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  )
}

/** The shared reading measure. Every centred block in the app uses this. */
export function Measure({ children, className = '' }) {
  return <div className={`mx-auto w-full max-w-[46rem] px-4 sm:px-6 ${className}`}>{children}</div>
}
