/* Applies the stored theme before first paint to avoid a flash.
 *
 * Lives in public/ as an external file rather than inline in index.html
 * so the production CSP can keep `script-src 'self'` without needing
 * 'unsafe-inline'. Loaded synchronously in <head> — it must run before
 * the first paint, so do not add `defer` or `async`. */
;(function () {
  try {
    var s = JSON.parse(localStorage.getItem('nova.settings') || '{}')
    var t = s.theme || 'light'
    if (t === 'system') {
      t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    document.documentElement.dataset.theme = t
    if (s.animations === false) document.documentElement.dataset.motion = 'off'
  } catch (e) {
    /* corrupt or unavailable storage — the markup default stands */
  }
})()
