import { Background } from './Background.jsx'

/**
 * App shell: ambient background, sidebar rail, and a flexible main column.
 * `sidebar` and `children` are rendered as siblings so the sidebar can be
 * fixed on mobile and in-flow on desktop.
 */
export function ChatLayout({ sidebar, children }) {
  return (
    <div className="relative flex h-full w-full overflow-hidden">
      <Background />
      {sidebar}
      <main className="relative flex min-w-0 flex-1 flex-col h-full">{children}</main>
    </div>
  )
}
