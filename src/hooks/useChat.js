import { useCallback, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { chat, generateImage, fitImagePrompt } from '../services/nvidiaService'
import { uid } from '../utils/storage'

function buildApiMessages(messages, model, systemPrompt) {
  const out = []
  if (systemPrompt?.trim()) out.push({ role: 'system', content: systemPrompt.trim() })
  for (const m of messages) {
    if (m.mode === 'image' || m.kind === 'image') continue // image requests/results are not chat context
    if (m.role === 'assistant') {
      if (m.content) out.push({ role: 'assistant', content: m.content })
      continue
    }
    const files = (m.attachments || []).filter((a) => a.kind === 'text' && a.text)
    const text = [
      ...files.map((a) => `[Attached file: ${a.name}${a.truncated ? ' (truncated)' : ''}]\n${a.text}\n[End of file]`),
      m.content,
    ].filter(Boolean).join('\n\n')
    const images = model.capabilities.vision ? (m.attachments || []).filter((a) => a.kind === 'image' && a.preview) : []
    if (images.length) {
      out.push({
        role: 'user',
        content: [{ type: 'text', text: text || 'Describe this image.' }, ...images.map((a) => ({ type: 'image_url', image_url: { url: a.preview } }))],
      })
    } else out.push({ role: 'user', content: text })
  }
  return out
}

export function useChat() {
  const { settings, apiKey, getModel, updateConversation, toast } = useApp()
  const [generatingId, setGeneratingId] = useState(null) // conversation id currently generating
  const abortRef = useRef(null)

  const run = useCallback(async (convId, history, modelId) => {
    const model = getModel(modelId)
    if (!model) return toast('Selected model is not available.', 'error')
    const aid = uid()
    const patchAssistant = (p) =>
      updateConversation(convId, (c) => ({ messages: c.messages.map((m) => (m.id === aid ? { ...m, ...p } : m)) }))

    updateConversation(convId, {
      messages: [...history, { id: aid, role: 'assistant', content: '', reasoning: '', model: modelId, streaming: true, createdAt: Date.now() }],
    })
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setGeneratingId(convId)
    try {
      const r = await chat({
        apiKey, model: modelId, stream: settings.stream, signal: ctrl.signal,
        messages: buildApiMessages(history, model, settings.systemPrompt),
        temperature: settings.temperature, maxTokens: settings.maxTokens,
        onToken: (_, full) => patchAssistant({ content: full }),
        onReasoning: (_, full) => patchAssistant({ reasoning: full }),
      })
      patchAssistant({ content: r.content, reasoning: r.reasoning, usage: r.usage, finish: r.finish, streaming: false })
    } catch (e) {
      if (e.name === 'AbortError') patchAssistant({ streaming: false, stopped: true })
      else {
        patchAssistant({ streaming: false, error: e.message })
        toast(e.message, 'error')
      }
    } finally {
      abortRef.current = null
      setGeneratingId(null)
    }
  }, [apiKey, settings, getModel, updateConversation, toast])

  // Text-to-image: `history` ends with the user's prompt message (mode: 'image').
  const runImage = useCallback(async (convId, history, imageModelId, chatModelId) => {
    const aid = uid()
    const prompt = history[history.length - 1].content
    const patch = (p) => updateConversation(convId, (c) => ({ messages: c.messages.map((m) => (m.id === aid ? { ...m, ...p } : m)) }))
    updateConversation(convId, {
      messages: [...history, { id: aid, role: 'assistant', kind: 'image', prompt, content: '', model: imageModelId, streaming: true, createdAt: Date.now() }],
    })
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setGeneratingId(convId)
    try {
      const fit = await fitImagePrompt({ apiKey, chatModel: chatModelId, text: prompt, signal: ctrl.signal })
      if (fit.shortened) patch({ promptUsed: fit.prompt, promptMethod: fit.method })
      const image = await generateImage({ apiKey, model: imageModelId, prompt: fit.prompt, signal: ctrl.signal })
      patch({ image, streaming: false })
    } catch (e) {
      if (e.name === 'AbortError') patch({ streaming: false, stopped: true })
      else { patch({ streaming: false, error: e.message }); toast(e.message, 'error') }
    } finally {
      abortRef.current = null
      setGeneratingId(null)
    }
  }, [apiKey, updateConversation, toast])

  const stop = useCallback(() => abortRef.current?.abort(), [])
  return { run, runImage, stop, generatingId }
}
