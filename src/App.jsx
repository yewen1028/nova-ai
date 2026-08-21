import { useCallback, useEffect, useRef, useState } from 'react'
import { ChatLayout } from './components/layout/ChatLayout.jsx'
import { Sidebar } from './components/layout/Sidebar.jsx'
import { TopBar } from './components/layout/TopBar.jsx'
import { MessageList } from './components/chat/MessageList.jsx'
import { ChatInput } from './components/chat/ChatInput.jsx'
import { SettingsModal } from './components/settings/SettingsModal.jsx'
import { VoiceMode } from './components/voice/VoiceMode.jsx'
import { useChat } from './hooks/useChat.js'
import { useSettings } from './hooks/useSettings.js'
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js'
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js'
import { useParallax } from './hooks/useParallax.js'
import { isConfigured } from './config/api.js'
import { storage } from './lib/utils.js'

export default function App() {
  const { settings, update, toggleTheme, resolvedTheme } = useSettings()
  const chat = useChat()
  const tts = useSpeechSynthesis()

  const [draft, setDraft] = useState('')
  const [collapsed, setCollapsed] = useState(() => storage.get('nova.sidebarCollapsed', false))
  const [mobileOpen, setMobileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [voiceModeOpen, setVoiceModeOpen] = useState(false)
  const [model, setModel] = useState(() => storage.get('nova.model', 'nova'))

  const apiConnected = isConfigured()

  useParallax(settings.animations)

  useEffect(() => storage.set('nova.sidebarCollapsed', collapsed), [collapsed])
  useEffect(() => storage.set('nova.model', model), [model])

  /* ---------- composer speech-to-text ---------- */
  const speech = useSpeechRecognition({
    onFinalResult: useCallback((text) => {
      // Append rather than replace, so dictation can extend a typed draft.
      setDraft((d) => (d ? `${d.trim()} ${text}` : text))
    }, []),
  })

  /* ---------- send ---------- */
  const send = useCallback(
    (text) => {
      chat.send(text)
      setDraft('')
      setMobileOpen(false)
    },
    [chat],
  )

  const handleSuggestion = useCallback(
    (prompt) => {
      send(prompt)
    },
    [send],
  )

  /* ---------- auto-play replies ---------- */
  const lastAssistant = [...chat.messages].reverse().find((m) => m.role === 'assistant')
  const autoPlayedRef = useRef(null)

  useEffect(() => {
    if (voiceModeOpen) return // voice mode drives playback itself
    if (!settings.autoPlayResponses || !settings.voiceOutput || !tts.supported) return
    if (!lastAssistant || lastAssistant.error || !lastAssistant.content) return
    if (autoPlayedRef.current === lastAssistant.id) return
    autoPlayedRef.current = lastAssistant.id
    tts.speak(lastAssistant.content, lastAssistant.id)
  }, [lastAssistant, settings.autoPlayResponses, settings.voiceOutput, tts, voiceModeOpen])

  /* ---------- global shortcuts ---------- */
  useEffect(() => {
    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        chat.newChat()
        setDraft('')
      }
      if (mod && e.key === '/') {
        e.preventDefault()
        setSettingsOpen((s) => !s)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [chat])

  const openVoiceMode = () => {
    speech.stop()
    setVoiceModeOpen(true)
  }

  return (
    <ChatLayout
      sidebar={
        <Sidebar
          conversations={chat.conversations}
          activeId={chat.activeId}
          onSelect={(id) => {
            chat.selectChat(id)
            setMobileOpen(false)
            setDraft('')
          }}
          onNew={() => {
            chat.newChat()
            setDraft('')
            setMobileOpen(false)
          }}
          onDelete={chat.deleteChat}
          onOpenSettings={() => {
            setSettingsOpen(true)
            setMobileOpen(false)
          }}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          theme={resolvedTheme}
          onToggleTheme={toggleTheme}
          apiConnected={apiConnected}
        />
      }
    >
      <TopBar
        title={chat.activeChat?.title ?? 'New chat'}
        model={model}
        onModelChange={setModel}
        onOpenMenu={() => setMobileOpen(true)}
        onNewChat={() => {
          chat.newChat()
          setDraft('')
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenVoiceMode={openVoiceMode}
        apiConnected={apiConnected}
      />

      <MessageList
        messages={chat.messages}
        isLoading={chat.isLoading}
        settings={settings}
        demoMode={!apiConnected}
        onSuggestion={handleSuggestion}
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
      />
    </ChatLayout>
  )
}
