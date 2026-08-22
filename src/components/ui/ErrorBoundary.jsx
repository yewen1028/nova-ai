import { Component } from 'react'
import { RefreshCw } from 'lucide-react'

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
    console.error('Nova crashed:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="grid h-full place-items-center bg-paper p-6">
        <div className="hatch w-full max-w-md rounded-xl border border-line-strong p-6">
          <p className="label">Crash</p>
          <h1 className="mt-1.5 text-lg font-semibold tracking-[-0.02em]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Nova hit an unexpected error and stopped rendering. Reloading usually fixes it.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto scroll-thin whitespace-pre-wrap rounded border border-line bg-paper p-3 text-left font-mono text-[11px] text-fg-muted">
            {String(this.state.error?.message || this.state.error)}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="invert-block mt-4 inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-85"
          >
            <RefreshCw size={15} strokeWidth={1.8} /> Reload
          </button>
        </div>
      </div>
    )
  }
}
