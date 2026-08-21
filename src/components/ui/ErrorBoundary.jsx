import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

/** Last-resort UI so a render crash never leaves a blank page. */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('NOVA crashed:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="h-full grid place-items-center p-6">
        <div className="max-w-md w-full glass border border-line rounded-2xl p-6 text-center">
          <AlertTriangle size={28} className="mx-auto text-danger" />
          <h1 className="mt-4 text-lg font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-fg-muted leading-relaxed">
            NOVA hit an unexpected error and stopped rendering. Reloading usually fixes it.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto scroll-thin rounded-lg border border-line bg-[var(--bg-deep)] p-3 text-left text-[11px] font-mono text-fg-muted whitespace-pre-wrap">
            {String(this.state.error?.message || this.state.error)}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
            style={{ background: 'linear-gradient(120deg, var(--accent), var(--accent-2))' }}
          >
            <RefreshCw size={15} /> Reload
          </button>
        </div>
      </div>
    )
  }
}
