import { memo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Check, Copy } from 'lucide-react'

/**
 * Allow only schemes that cannot execute script. Relative links and
 * in-page anchors are fine; everything else must opt in explicitly.
 */
function isSafeHref(href) {
  if (typeof href !== 'string') return false
  const value = href.trim()
  if (!value) return false
  // Strip characters browsers ignore when parsing a scheme, so
  // "java\tscript:" and "  javascript:" cannot slip past the check.
  const probe = value.replace(new RegExp('[\\u0000-\\u0020]', 'g'), '').toLowerCase()
  if (/^(?:javascript|data|vbscript|file|blob):/.test(probe)) return false
  if (/^[a-z][a-z0-9+.-]*:/.test(probe)) {
    return /^(?:https?|mailto|tel):/.test(probe)
  }
  return true // relative path, #anchor, or protocol-relative //host
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable (insecure context) — silently ignore */
    }
  }

  return (
    <div className="group/code relative my-3 rounded-xl overflow-hidden border border-line bg-[var(--bg-deep)]">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-line bg-surface">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code"
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] text-fg-muted hover:text-fg hover:bg-surface-strong transition"
        >
          {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto scroll-thin p-3.5">
        <code>{code}</code>
      </pre>
    </div>
  )
}

const components = {
  code({ inline, className, children, ...props }) {
    const text = String(children).replace(/\n$/, '')
    const match = /language-(\w+)/.exec(className || '')
    // react-markdown v9 omits `inline`; a fenced block always ends up
    // inside a <pre>, which react-markdown signals via the language class
    // or a trailing newline in the source.
    const isBlock = Boolean(match) || text.includes('\n')
    if (inline || !isBlock) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      )
    }
    return <CodeBlock language={match?.[1]} code={text} />
  },
  pre({ children }) {
    return <>{children}</>
  },
  a({ children, href, ...props }) {
    // Model output is untrusted input. react-markdown escapes raw HTML,
    // but a link target is still attacker-controlled: `javascript:` and
    // `data:` URLs execute on click, so anything outside a known-safe
    // scheme is rendered as inert text.
    const safe = isSafeHref(href)
    if (!safe) {
      return <span className="underline decoration-dotted">{children}</span>
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" {...props}>
        {children}
      </a>
    )
  },
  table({ children }) {
    return (
      <div className="overflow-x-auto scroll-thin my-3">
        <table>{children}</table>
      </div>
    )
  },
}

export const Markdown = memo(function Markdown({ children }) {
  return (
    <div className="prose-nova">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  )
})
