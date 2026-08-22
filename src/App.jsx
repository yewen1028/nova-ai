import { useCallback, useEffect, useRef, useState } from 'react'
import { AppShell } from './components/layout/AppShell.jsx'
import { HeaderBar } from './components/layout/HeaderBar.jsx'
import { MessageList } from './components/chat/MessageList.jsx'
import { ChatInput } from './components/chat/ChatInput.jsx'
import { HistorySheet } from './components/chat/HistorySheet.jsx'
import { SettingsModal } from './components/settings/SettingsModal.jsx'
import { VoiceMode } from './components/voice/VoiceMode.jsx'
import { useBloub } from './components/bloub/BloubContext.jsx'
import { useChat } from './hooks/useChat.js'
import { useSettings } from './hooks/useSettings.js'
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js'
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js'
import { isConfigured } from './config/api.js'
import { storage } from './lib/utils.js'

export default function App() {
  const { settings, update, toggleTheme, resolvedTheme } = useSettings()
  const chat = useChat()
  const tts = useSpeechSynthesis()
  const { setBase, react } = useBloub()

  const [draft, setDraft] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [voiceModeOpen, setVoiceModeOpen] = useState(false)
  const [voiceListening, setVoiceListening] = useState(false)
  const [model, setModel] = useState(() => storage.get('nova.model', 'nova'))

  const apiConnected = isConfigured()

  useEffect(() => storage.set('nova.model', model), [model])

  /* ---------- composer speech-to-text ---------- */
  const speech = useSpeechRecognition({
    onFinalResult: useCallback((text) => {
      // Append rather than replace, so dictation can extend a typed draft.
      setDraft((d) => (d ? `${d.trim()} ${text}` : text))
    }, []),
  })

  /* ---------- what the mascot is doing ---------- */
  const listening = speech.isListening || voiceListening
  const restingState = chat.isLoading
    ? 'thinking'
    : listening
      ? 'listening'
      : tts.isSpeaking
        ? 'speaking'
        : draft.trim()
          ? 'attentive'
          : 'idle'

  useEffect(() => setBase(restingState), [restingState, setBase])

  /* ---------- send ---------- */
  const send = useCallback(
    (text) => {
      chat.send(text)
      setDraft('')
    },
    [chat],
  )

  /* ---------- react to each new reply ---------- */
  const lastAssistant = [...chat.messages].reverse().find((m) => m.role === 'assistant')
  const seenReplyRef = useRef(null)

  useEffect(() => {
    if (!lastAssistant || seenReplyRef.current === lastAssistant.id) return
    // Skip conversations restored from storage — only live arrivals get a reaction.
    const fresh = Date.now() - lastAssistant.ts < 4000
    seenReplyRef.current = lastAssistant.id
    if (fresh) react(lastAssistant.error ? 'alert' : 'happy')
  }, [lastAssistant, react])

  /* ---------- auto-play replies ---------- */
  const autoPlayedRef = useRef(null)

  useEffect(() => {
    if (voiceModeOpen) return // voice mode drives playback itself
    if (!settings.autoPlayResponses || !settings.voiceOutput || !tts.supported) return
    if (!lastAssistant || lastAssistant.error || !lastAssistant.content) return
    if (autoPlayedRef.current === lastAssistant.id) return
    autoPlayedRef.current = lastAssistant.id
    tts.speak(lastAssistant.content, lastAssistant.id)
  }, [lastAssistant, settings.autoPlayResponses, settings.voiceOutput, tts, voiceModeOpen])

  /* ---------- shortcuts ---------- */
  const newChat = useCallback(() => {
    chat.newChat()
    setDraft('')
  }, [chat])

  useEffect(() => {
    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod) return
      const key = e.key.toLowerCase()
      if (key === 'k') {
        e.preventDefault()
        react('greet')
        newChat()
      } else if (key === 'j') {
        e.preventDefault()
        setHistoryOpen((o) => !o)
      } else if (e.key === '/') {
        e.preventDefault()
        setSettingsOpen((s) => !s)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [newChat, react])

  const openVoiceMode = () => {
    speech.stop()
    setVoiceModeOpen(true)
  }

  return (
    <AppShell
      header={
        <HeaderBar
          title={chat.activeChat?.title ?? 'New chat'}
          onOpenHistory={() => setHistoryOpen(true)}
          onNewChat={newChat}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenVoiceMode={openVoiceMode}
          onToggleTheme={toggleTheme}
          theme={resolvedTheme}
          apiConnected={apiConnected}
        />
      }
    >
      <MessageList
        messages={chat.messages}
        isLoading={chat.isLoading}
        settings={settings}
        demoMode={!apiConnected}
        onSuggestion={send}
        onRegenerate={chat.regenerate}
        onFeedback={chat.setFeedback}
        onSpeak={(m) => tts.toggle(m.content, m.id)}
        speakingId={tts.speakingId}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <ChatInput
        value={draft}
        onChange={setDraft}
        onSend={send}
        onStop={chat.stop}
        isLoading={chat.isLoading}
        enterToSend={settings.enterToSend}
        speech={speech}
        voiceInputEnabled={settings.voiceInput}
        onOpenVoiceMode={openVoiceMode}
        model={model}
        onModelChange={setModel}
      />

      <HistorySheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        conversations={chat.conversations}
        activeId={chat.activeId}
        onSelect={(id) => {
          chat.selectChat(id)
          setDraft('')
        }}
        onNew={newChat}
        onDelete={chat.deleteChat}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={update}
        onClearAll={chat.clearAll}
      />

      <VoiceMode
        open={voiceModeOpen}
        onClose={() => setVoiceModeOpen(false)}
        onSend={send}
        isLoading={chat.isLoading}
        lastAssistantMessage={lastAssistant}
        tts={tts}
        voiceOutputEnabled={settings.voiceOutput}
        onListeningChange={setVoiceListening}
      />
    </AppShell>
  )
}
