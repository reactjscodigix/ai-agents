import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { load, save, uid } from '../utils/storage'
import { DEFAULT_MODELS, DEFAULT_MODEL_ID } from '../data/models'
import { DEFAULT_PROMPTS } from '../data/defaultPrompts'
import { resolveKey } from '../services/nvidiaService'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const DEFAULT_SETTINGS = {
  apiKey: '', // optional override of VITE_NVIDIA_API_KEY; stored in localStorage
  defaultModel: DEFAULT_MODEL_ID,
  temperature: 0.7,
  maxTokens: 4096, // default model emits reasoning tokens first; small limits can end with an empty answer
  stream: true,
  theme: 'light',
  systemPrompt: 'Your name is Alpha. You are a helpful, accurate AI assistant. Use Markdown for formatting.',
  userName: 'You',
}

function useDebouncedSave(key, value, delay = 300, onFail) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const t = setTimeout(() => { if (!save(key, value)) onFail?.() }, delay)
    return () => clearTimeout(t)
  }, [key, value, delay]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    const s = load('settings', {})
    // uiV 2 = new light "Alpha" look; reset theme once for older saved settings
    return { ...DEFAULT_SETTINGS, ...s, ...(s.uiV === 2 ? {} : { theme: 'light' }), uiV: 2 }
  })
  const [modelState, setModelState] = useState(() => load('models', { disabled: [], custom: [] }))
  const [conversations, setConversations] = useState(() => load('conversations', []))
  const [prompts, setPrompts] = useState(() => load('prompts', DEFAULT_PROMPTS))
  const [toasts, setToasts] = useState([])
  const [draft, setDraft] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024)

  const toast = useCallback((message, type = 'info') => {
    const id = uid()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'error' ? 7000 : 3500)
  }, [])
  const dismissToast = (id) => setToasts((t) => t.filter((x) => x.id !== id))

  const quotaWarn = useCallback(() => toast('Browser storage is full — delete old chats to keep saving.', 'error'), [toast])
  useDebouncedSave('settings', settings)
  useDebouncedSave('models', modelState)
  useDebouncedSave('conversations', conversations, 500, quotaWarn)
  useDebouncedSave('prompts', prompts)

  useEffect(() => {
    document.documentElement.classList.toggle('light', settings.theme === 'light')
  }, [settings.theme])

  const updateSettings = (patch) => setSettings((s) => ({ ...s, ...patch }))
  const apiKey = resolveKey(settings.apiKey)

  // ---- models ----
  const models = useMemo(
    () => [...DEFAULT_MODELS, ...modelState.custom].map((m) => ({ ...m, enabled: !modelState.disabled.includes(m.id) })),
    [modelState],
  )
  const chatModels = useMemo(() => models.filter((m) => m.enabled && m.capabilities.chat), [models])
  const getModel = useCallback((id) => models.find((m) => m.id === id), [models])
  const toggleModel = (id) =>
    setModelState((s) => ({ ...s, disabled: s.disabled.includes(id) ? s.disabled.filter((x) => x !== id) : [...s.disabled, id] }))
  const addCustomModel = (m) => {
    if (models.some((x) => x.id === m.id)) return toast('That model ID is already in the list.', 'error')
    setModelState((s) => ({
      ...s,
      custom: [...s.custom, {
        id: m.id, name: m.name || m.id, category: m.category, custom: true,
        description: m.description || 'Custom model added by you. Capabilities are as you declared them.',
        capabilities: { chat: false, vision: false, reasoning: false, code: false, embeddings: false, ...m.capabilities },
      }],
    }))
    toast('Custom model added.', 'success')
  }
  const removeCustomModel = (id) => setModelState((s) => ({ ...s, custom: s.custom.filter((m) => m.id !== id) }))

  // ---- conversations ----
  const createConversation = useCallback((model) => {
    const c = { id: uid(), title: 'New chat', messages: [], model: model || settings.defaultModel, pinned: false, archived: false, createdAt: Date.now(), updatedAt: Date.now() }
    setConversations((cs) => [c, ...cs])
    return c
  }, [settings.defaultModel])
  const updateConversation = useCallback((id, patch) =>
    setConversations((cs) => cs.map((c) => (c.id === id ? { ...c, ...(typeof patch === 'function' ? patch(c) : patch), updatedAt: Date.now() } : c))), [])
  const deleteConversation = (id) => setConversations((cs) => cs.filter((c) => c.id !== id))
  const clearAllConversations = () => setConversations([])
  const importConversations = (list) => setConversations((cs) => {
    const ids = new Set(cs.map((c) => c.id))
    return [...cs, ...list.filter((c) => c && c.id && Array.isArray(c.messages) && !ids.has(c.id))]
  })

  // ---- prompts ----
  const addPrompt = (p) => setPrompts((ps) => [{ ...p, id: uid(), favorite: false }, ...ps])
  const updatePrompt = (id, patch) => setPrompts((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const deletePrompt = (id) => setPrompts((ps) => ps.filter((p) => p.id !== id))

  const value = {
    settings, updateSettings, apiKey,
    models, chatModels, getModel, toggleModel, addCustomModel, removeCustomModel,
    conversations, createConversation, updateConversation, deleteConversation, clearAllConversations, importConversations,
    prompts, addPrompt, updatePrompt, deletePrompt,
    toasts, toast, dismissToast, draft, setDraft, sidebarOpen, setSidebarOpen,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
