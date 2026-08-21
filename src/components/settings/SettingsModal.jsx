import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Monitor,
  Moon,
  PlugZap,
  Sun,
  Trash2,
  XCircle,
} from 'lucide-react'
import { Modal } from '../ui/Modal.jsx'
import { GhostButton, Segmented, SettingRow, Toggle } from '../ui/Controls.jsx'
import { testConnection } from '../../services/aiService.js'
import { API_PROVIDER, isConfigured } from '../../config/api.js'
import { speechRecognitionSupported } from '../../hooks/useSpeechRecognition.js'
import { speechSynthesisSupported } from '../../hooks/useSpeechSynthesis.js'
import { cn } from '../../lib/utils.js'

const THEME_OPTIONS = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
]

export function SettingsModal({ open, onClose, settings, onUpdate, onClearAll }) {
  const [test, setTest] = useState(null) // {status, message, detail}
  const [confirmClear, setConfirmClear] = useState(false)
  const connected = isConfigured()

  const runTest = async () => {
    setTest({ status: 'loading' })
    const result = await testConnection()
    setTest({
      status: result.ok ? 'ok' : 'fail',
      message: result.message,
      detail: result.detail,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Settings"
      description="Preferences are saved in this browser."
      size="md"
    >
      <div className="space-y-7">
        <Section title="Appearance">
          <SettingRow title="Theme" hint="Dark is the default NOVA look.">
            <Segmented
              label="Theme"
              value={settings.theme}
              onChange={(theme) => onUpdate({ theme })}
              options={THEME_OPTIONS}
            />
          </SettingRow>
          <Divider />
          <SettingRow
            title="Enable animations"
            hint="Background motion, parallax and transitions. Reduced-motion system settings always win."
            htmlFor="set-anim"
          >
            <Toggle
              id="set-anim"
              label="Enable animations"
              checked={settings.animations}
              onChange={(v) => onUpdate({ animations: v })}
            />
          </SettingRow>
        </Section>

        <Section title="Chat">
          <SettingRow
            title="Enter to send"
            hint="When off, use Ctrl / ⌘ + Enter to send."
            htmlFor="set-enter"
          >
            <Toggle
              id="set-enter"
              label="Enter to send"
              checked={settings.enterToSend}
              onChange={(v) => onUpdate({ enterToSend: v })}
            />
          </SettingRow>
          <Divider />
          <SettingRow title="Show timestamps" htmlFor="set-ts">
            <Toggle
              id="set-ts"
              label="Show timestamps"
              checked={settings.showTimestamps}
              onChange={(v) => onUpdate({ showTimestamps: v })}
            />
          </SettingRow>
        </Section>

        <Section title="Voice">
          <SettingRow
            title="Voice input"
            hint={
              speechRecognitionSupported
                ? 'Speech-to-text in the composer and voice mode.'
                : 'Not supported in this browser.'
            }
            htmlFor="set-vin"
          >
            <Toggle
              id="set-vin"
              label="Voice input"
              checked={settings.voiceInput && speechRecognitionSupported}
              onChange={(v) => onUpdate({ voiceInput: v })}
            />
          </SettingRow>
          <Divider />
          <SettingRow
            title="Voice output"
            hint={
              speechSynthesisSupported
                ? 'Adds a Listen button to every reply.'
                : 'Not supported in this browser.'
            }
            htmlFor="set-vout"
          >
            <Toggle
              id="set-vout"
              label="Voice output"
              checked={settings.voiceOutput && speechSynthesisSupported}
              onChange={(v) => onUpdate({ voiceOutput: v })}
            />
          </SettingRow>
          <Divider />
          <SettingRow
            title="Auto-play responses"
            hint="Read each reply aloud as soon as it arrives."
            htmlFor="set-auto"
          >
            <Toggle
              id="set-auto"
              label="Auto-play responses"
              checked={settings.autoPlayResponses}
              onChange={(v) => onUpdate({ autoPlayResponses: v })}
            />
          </SettingRow>
        </Section>

        <Section title="API">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium">API Status</p>
              <p className="mt-0.5 text-xs text-fg-muted">
                {connected
                  ? `Configured · ${API_PROVIDER} request format`
                  : 'Not configured — NOVA is replying with mock responses.'}
              </p>
            </div>
            <span
              className={cn(
                'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold',
                connected
                  ? 'border-success/40 text-success bg-success/10'
                  : 'border-line text-fg-subtle bg-surface-strong',
              )}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: connected ? 'var(--success)' : 'var(--fg-subtle)' }}
              />
              {connected ? 'Connected' : 'Not Connected'}
            </span>
          </div>

          <GhostButton onClick={runTest} disabled={test?.status === 'loading'} className="w-full">
            {test?.status === 'loading' ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Testing connection…
              </>
            ) : (
              <>
                <PlugZap size={15} /> Test API Connection
              </>
            )}
          </GhostButton>

          {test && test.status !== 'loading' && (
            <div
              className={cn(
                'mt-3 rounded-xl border p-3.5 animate-pop',
                test.status === 'ok'
                  ? 'border-success/35 bg-success/10'
                  : 'border-danger/35 bg-danger/10',
              )}
            >
              <p className="flex items-center gap-2 text-[13px] font-semibold">
                {test.status === 'ok' ? (
                  <CheckCircle2 size={15} className="text-success" />
                ) : (
                  <XCircle size={15} className="text-danger" />
                )}
                {test.status === 'ok' ? '✓ ' : '✕ '}
                {test.message}
              </p>
              {test.detail && (
                <p className="mt-1.5 text-[12px] text-fg-muted leading-relaxed break-words">
                  {test.detail}
                </p>
              )}
            </div>
          )}

          <p className="mt-3 flex gap-2 rounded-xl border border-line bg-surface-strong p-3 text-[11px] text-fg-muted leading-relaxed">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-fg-subtle" />
            <span>
              Keys are read from <code className="font-mono text-fg">.env</code> and are never
              shown here. Never ship a production key in a frontend build — proxy it through a
              backend or serverless function.
            </span>
          </p>
        </Section>

        <Section title="Data">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium">Clear all conversations</p>
              <p className="mt-0.5 text-xs text-fg-muted">
                Removes every chat stored in this browser. Cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true)
                  setTimeout(() => setConfirmClear(false), 4000)
                  return
                }
                onClearAll()
                setConfirmClear(false)
                onClose()
              }}
              className={cn(
                'shrink-0 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition',
                confirmClear
                  ? 'border-danger/50 bg-danger/15 text-danger'
                  : 'border-line bg-surface-strong text-fg-muted hover:text-danger hover:border-danger/40',
              )}
            >
              <Trash2 size={14} />
              {confirmClear ? 'Tap again to confirm' : 'Clear'}
            </button>
          </div>
        </Section>
      </div>
    </Modal>
  )
}

function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Divider() {
  return <div className="h-px bg-line" />
}
