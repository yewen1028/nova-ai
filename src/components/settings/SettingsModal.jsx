import { useState } from 'react'
import { Loader2, Monitor, Moon, PlugZap, Sun, Trash2 } from 'lucide-react'
import { Modal } from '../ui/Modal.jsx'
import { GhostButton, Segmented, SettingRow, Toggle } from '../ui/Controls.jsx'
import { Bloub } from '../bloub/Bloub.jsx'
import { useBloub } from '../bloub/BloubContext.jsx'
import { testConnection } from '../../services/aiService.js'
import { API_PROVIDER, isConfigured } from '../../config/api.js'
import { speechRecognitionSupported } from '../../hooks/useSpeechRecognition.js'
import { speechSynthesisSupported } from '../../hooks/useSpeechSynthesis.js'
import { cn } from '../../lib/utils.js'

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

/** The reactions worth letting someone poke at directly. */
const MOODS = ['happy', 'wink', 'wide', 'nod', 'burst', 'sad', 'alert', 'greet']

export function SettingsModal({ open, onClose, settings, onUpdate, onClearAll }) {
  const [test, setTest] = useState(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const { state, react } = useBloub()
  const connected = isConfigured()

  const runTest = async () => {
    setTest({ status: 'loading' })
    const result = await testConnection()
    react(result.ok ? 'happy' : 'alert')
    setTest({ status: result.ok ? 'ok' : 'fail', message: result.message, detail: result.detail })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Settings"
      description="Preferences are saved in this browser."
      size="md"
    >
      <div className="space-y-8">
        <Section title="Nova">
          <div className="flex items-center gap-5 py-2">
            <Bloub state={state} size={72} className="text-ink" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Say something to it</p>
              <p className="mt-0.5 text-xs leading-relaxed text-fg-muted">
                Nova reacts to every action in the app. These are the moods it uses.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => react(m)}
                    className="label rounded border border-line px-2 py-1 text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section title="Appearance">
          <SettingRow title="Theme" hint="Black on white, or white on black.">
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
            hint="Mascot motion and transitions. A reduced-motion system setting always wins."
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
            hint="When off, use Ctrl / ⌘ + Enter."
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
                ? 'Adds a Listen action to every reply.'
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
            <div className="min-w-0">
              <p className="text-sm font-medium">Status</p>
              <p className="mt-0.5 text-xs text-fg-muted">
                {connected
                  ? `Configured · ${API_PROVIDER} request format`
                  : 'Not configured — replies are mocked.'}
              </p>
            </div>
            <span
              className={cn(
                'label shrink-0 rounded border px-2 py-1',
                connected ? 'invert-block border-ink' : 'border-line text-fg-subtle',
              )}
            >
              {connected ? 'Connected' : 'Offline'}
            </span>
          </div>

          <GhostButton onClick={runTest} disabled={test?.status === 'loading'} className="w-full">
            {test?.status === 'loading' ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Testing…
              </>
            ) : (
              <>
                <PlugZap size={15} strokeWidth={1.8} /> Test connection
              </>
            )}
          </GhostButton>

          {test && test.status !== 'loading' && (
            <div
              className={cn(
                'mt-3 rounded-lg border p-3.5 animate-pop',
                test.status === 'ok' ? 'border-line' : 'hatch border-line-strong',
              )}
            >
              <p className="label">{test.status === 'ok' ? 'Pass' : 'Fail'}</p>
              <p className="mt-1 text-[13px] font-medium">{test.message}</p>
              {test.detail && (
                <p className="mt-1 text-[12px] leading-relaxed break-words text-fg-muted">
                  {test.detail}
                </p>
              )}
            </div>
          )}

          <p className="mt-3 rounded-lg border border-line p-3 text-[11.5px] leading-relaxed text-fg-muted">
            Keys are read from <code className="font-mono text-fg">.env</code> and never shown
            here. Never ship a production key in a frontend build — proxy it through a backend or
            serverless function.
          </p>
        </Section>

        <Section title="Data">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="min-w-0">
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
                  react('wide')
                  setTimeout(() => setConfirmClear(false), 4000)
                  return
                }
                react('sad')
                onClearAll()
                setConfirmClear(false)
                onClose()
              }}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors',
                confirmClear
                  ? 'invert-block border-ink'
                  : 'border-line text-fg-muted hover:border-line-strong hover:text-fg',
              )}
            >
              <Trash2 size={14} strokeWidth={1.8} />
              {confirmClear ? 'Confirm' : 'Clear'}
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
      <h3 className="label mb-1.5 text-fg-subtle">{title}</h3>
      {children}
    </section>
  )
}

function Divider() {
  return <div className="h-px bg-line" />
}
