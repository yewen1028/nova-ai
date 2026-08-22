import { useCallback, useEffect, useMemo, useState } from 'react'
import { storage } from '../lib/utils.js'

const KEY = 'nova.settings'

export const DEFAULT_SETTINGS = {
  theme: 'light', // 'light' | 'dark' | 'system'
  enterToSend: true,
  showTimestamps: true,
  animations: true,
  voiceInput: true,
  voiceOutput: true,
  autoPlayResponses: false,
}

function resolveTheme(theme) {
  if (theme !== 'system') return theme
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function useSettings() {
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...storage.get(KEY, {}),
  }))

  // Persist + reflect onto <html> so CSS can react without prop drilling.
  useEffect(() => {
    storage.set(KEY, settings)
    const root = document.documentElement
    root.dataset.theme = resolveTheme(settings.theme)
    root.dataset.motion = settings.animations ? 'on' : 'off'
  }, [settings])

  // Follow the OS when the theme is set to "system".
  useEffect(() => {
    if (settings.theme !== 'system' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      document.documentElement.dataset.theme = mq.matches ? 'dark' : 'light'
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [settings.theme])

  const update = useCallback((patch) => {
    setSettings((s) => ({ ...s, ...patch }))
  }, [])

  const toggleTheme = useCallback(() => {
    setSettings((s) => ({
      ...s,
      theme: resolveTheme(s.theme) === 'dark' ? 'light' : 'dark',
    }))
  }, [])

  const resolvedTheme = useMemo(() => resolveTheme(settings.theme), [settings.theme])

  return { settings, update, toggleTheme, resolvedTheme }
}
