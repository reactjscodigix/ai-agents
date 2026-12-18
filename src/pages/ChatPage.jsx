import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useChat } from '../hooks/useChat'
import ChatWindow from '../components/ChatWindow'
import ChatInput from '../components/ChatInput'
import WelcomeScreen from '../components/WelcomeScreen'
import { uid } from '../utils/storage'

export default function ChatPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { conversations, createConversation, updateConversation, settings, apiKey, draft, setDraft, getModel, chatModels, models, toast } = useApp()
  const { run, runImage, stop, generatingId } = useChat()
  const conv = conversations.find((c) => c.id === id)
  const [text, setText] = useState('')
  const [pendingModel, setPendingModel] = useState(null)

  // Unknown conversation id -> go home
  useEffect(() => { if (id && !conv) navigate('/', { replace: true }) }, [id, conv, navigate])

  // Prompt library / welcome screen hand text over via context draft
  useEffect(() => { if (draft) { setText(draft); setDraft('') } }, [draft, setDraft])

  const modelId = (() => {
    const wanted = conv?.model ?? pendingModel ?? settings.defaultModel
    if (getModel(wanted)?.enabled) return wanted
    return chatModels[0]?.id || wanted
  })()
  const busy = !!generatingId && generatingId === conv?.id
  const anyBusy = !!generatingId
  const messages = conv?.messages || []

  const changeModel = (m) => (conv ? updateConversation(conv.id, { model: m }) : setPendingModel(m))

  const imageModel = models.find((m) => m.enabled && m.capabilities.image)

  const send = async (content, attachments = [], mode = 'chat') => {
    if (anyBusy) return toast('Wait for the current response to finish, or stop it.', 'error')
    if (mode === 'image' && !imageModel) return toast('No image model enabled. Enable one in Explore Models.', 'error')
    let c = conv
    if (!c) {
      c = createConversation(modelId)
      navigate(`/c/${c.id}`)
    }
    const userMsg = { id: uid(), role: 'user', content, attachments: mode === 'image' ? [] : attachments, mode, createdAt: Date.now() }
    const title = c.title === 'New chat' ? (content || attachments[0]?.name || 'New chat').slice(0, 48) : c.title
    const history = [...(c.messages || []), userMsg]
    updateConversation(c.id, { title, model: modelId })
    setText('')
    if (mode === 'image') await runImage(c.id, history, imageModel.id, modelId)
    else await run(c.id, history, modelId)
  }

  // Re-run a history that ends in a user message, using image or chat depending on that message
  const resume = (history) => {
    const lastUser = history[history.length - 1]
    if (lastUser?.mode === 'image' && imageModel) runImage(conv.id, history, imageModel.id, modelId)
    else run(conv.id, history, modelId)
  }

  const regenerate = () => {
    const last = messages[messages.length - 1]
    if (!conv || anyBusy || last?.role !== 'assistant') return
    resume(messages.slice(0, -1))
  }

  const edit = (msgId, newText) => {
    if (!conv || anyBusy) return
    const i = messages.findIndex((m) => m.id === msgId)
    if (i < 0) return
    resume([...messages.slice(0, i), { ...messages[i], content: newText }])
  }

  const feedback = (msgId, v) =>
    updateConversation(conv.id, (c) => ({ messages: c.messages.map((m) => (m.id === msgId ? { ...m, feedback: m.feedback === v ? null : v } : m)) }))

  return (
    <div className="flex h-full min-h-0 flex-col">
      {messages.length === 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto"><WelcomeScreen onPick={setText} hasKey={!!apiKey || !import.meta.env.DEV} /></div>
      ) : (
        <ChatWindow messages={messages} busy={busy} onRegenerate={regenerate} onEdit={edit} onFeedback={feedback} />
      )}
      <ChatInput canImage={!!imageModel} text={text} setText={setText} onSend={send} onStop={stop} busy={busy} modelId={modelId} onModelChange={changeModel} />
    </div>
  )
}
