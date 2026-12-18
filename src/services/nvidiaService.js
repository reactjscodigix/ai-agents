// NVIDIA NIM API client (browser, fetch + ReadableStream).
// SECURITY: any key used here lives in the browser. Local prototype only - see README.
// The key is never logged.

const ENV_KEY = import.meta.env.VITE_NVIDIA_API_KEY
const ENV_BASE = import.meta.env.VITE_NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1'

// NVIDIA does not send CORS headers, so in dev we go through the Vite proxy (/nvidia-api).
// In production the same path is proxied by vercel.json / public/_redirects (host rewrite, no server code).
export const getBaseUrl = () => '/nvidia-api'
void ENV_BASE

export const hasEnvKey = () => !!ENV_KEY && ENV_KEY !== 'YOUR_NVIDIA_API_KEY'
export const resolveKey = (settingsKey) => (settingsKey && settingsKey.trim()) || (hasEnvKey() ? ENV_KEY : '')

export class NvidiaError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'NvidiaError'
    this.status = status
  }
}

async function toError(res) {
  let detail = ''
  try {
    const t = await res.text()
    try {
      const j = JSON.parse(t)
      detail = j.detail || j.error?.message || j.message || t
      if (typeof detail !== 'string') detail = JSON.stringify(detail)
    } catch {
      detail = t
    }
  } catch { /* ignore */ }
  const hints = {
    401: 'Invalid or missing API key. Check it in Settings.',
    403: 'Access denied for this model with your API key.',
    404: 'This model is not available for your account (404).',
    429: 'Rate limit reached. Wait a moment and retry.',
  }
  return new NvidiaError(`${hints[res.status] || `Request failed (${res.status})`}${detail ? ` — ${detail.slice(0, 300)}` : ''}`, res.status)
}

function headers(apiKey) {
  // In production the server proxy may hold the key, so a missing browser key is allowed here;
  // the proxy answers 401 if no key exists anywhere.
  const h = { 'Content-Type': 'application/json' }
  if (apiKey) h.Authorization = `Bearer ${apiKey}`
  return h
}

async function post(path, body, apiKey, signal) {
  const h = headers(apiKey) // throws a clear "no API key" error before any network call
  let res
  try {
    res = await fetch(`${getBaseUrl()}${path}`, { method: 'POST', headers: h, body: JSON.stringify(body), signal })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new NvidiaError('Network error: could not reach the NVIDIA API. Check your connection (locally, make sure `npm run dev` is running so the proxy works).')
  }
  if (!res.ok) throw await toError(res)
  return res
}

/**
 * Chat completion. Calls onToken(delta, fullText) / onReasoning(delta, fullReasoning) while streaming.
 * Returns { content, reasoning, usage }.
 */
export async function chat({ apiKey, model, messages, temperature = 0.7, maxTokens = 1024, stream = true, signal, onToken, onReasoning, extra }) {
  const body = { model, messages, temperature, max_tokens: maxTokens, stream, ...extra }
  if (!stream) {
    const res = await post('/chat/completions', body, apiKey, signal)
    const j = await res.json()
    const msg = j.choices?.[0]?.message || {}
    const content = msg.content || ''
    const reasoning = msg.reasoning_content || msg.reasoning || ''
    onReasoning?.(reasoning, reasoning)
    onToken?.(content, content)
    return { content, reasoning, usage: j.usage || null, finish: j.choices?.[0]?.finish_reason }
  }

  body.stream_options = { include_usage: true }
  let res
  try {
    res = await post('/chat/completions', body, apiKey, signal)
  } catch (e) {
    if (e.status !== 400) throw e
    delete body.stream_options // some deployments reject stream_options
    res = await post('/chat/completions', body, apiKey, signal)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = '', content = '', reasoning = '', usage = null, finish = null
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop()
    for (const raw of lines) {
      const line = raw.trim()
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (!data || data === '[DONE]') continue
      let j
      try { j = JSON.parse(data) } catch { continue }
      if (j.error) throw new NvidiaError(j.error.message || 'Stream error')
      if (j.usage) usage = j.usage
      const choice = j.choices?.[0]
      if (!choice) continue
      if (choice.finish_reason) finish = choice.finish_reason
      const d = choice.delta || {}
      const r = d.reasoning_content || d.reasoning
      if (r) { reasoning += r; onReasoning?.(r, reasoning) }
      if (d.content) { content += d.content; onToken?.(d.content, content) }
    }
  }
  return { content, reasoning, usage, finish }
}

// Downscale + recompress so images fit in localStorage (original is ~250KB+ base64 each).
async function shrinkJpeg(b64, max = 768) {
  const src = `data:image/jpeg;base64,${b64}`
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })
    const s = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.85)
  } catch { return src }
}

export const IMAGE_PROMPT_LIMIT = 800 // hard limit of the image API (HTTP 422 above this)
const SAFE_LIMIT = 760

function trimAtBoundary(text, max = SAFE_LIMIT) {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(', '), cut.lastIndexOf('; '))
  return (i > max * 0.6 ? cut.slice(0, i) : cut.slice(0, cut.lastIndexOf(' '))).trim()
}

/**
 * Long prompts are condensed by a chat model into <= ~760 chars (keeping subjects, style,
 * colors, lighting, composition, text to render). Falls back to a clean truncation.
 * Returns { prompt, shortened, method }.
 */
export async function fitImagePrompt({ apiKey, chatModel, text, signal }) {
  const t = text.trim()
  if (t.length <= IMAGE_PROMPT_LIMIT) return { prompt: t, shortened: false }
  // Ask for a word budget (models can't count characters reliably, and asking them to makes
  // reasoning models think until they run out of tokens). Thinking is switched off for this
  // small task; models that reject that option are retried without it.
  // If the result is still too long, condense the model's own output once more, stricter.
  const condense = async (src, words) => {
    const args = {
      apiKey, model: chatModel, stream: false, signal, temperature: 0.3, maxTokens: 4096,
      messages: [
        { role: 'system', content: `You rewrite long text-to-image prompts into a short one. Output ONLY the rewritten prompt: one paragraph, at most ${words} words, short comma-separated phrases. Keep the important visual elements: subjects, actions, setting, camera/composition, style, colors, lighting, mood and any exact text to show in the image. Drop repetition and filler. No preamble, quotes or markdown.` },
        { role: 'user', content: src },
      ],
    }
    try {
      return await chat({ ...args, extra: { chat_template_kwargs: { enable_thinking: false } } })
    } catch (e) {
      if (e.status !== 400 && e.status !== 422) throw e
      return chat(args)
    }
  }
  let source = t
  for (const words of [90, 60]) {
    try {
      const r = await condense(source, words)
      const out = (r.content || '').trim().replace(/^["'`]+|["'`]+$/g, '').replace(/\s+/g, ' ')
      if (out.length >= 20 && out.length <= IMAGE_PROMPT_LIMIT) return { prompt: out, shortened: true, method: 'summarized' }
      if (out.length > IMAGE_PROMPT_LIMIT) { source = out; continue }
      break // empty/garbage reply: fall back
    } catch (e) {
      if (e.name === 'AbortError') throw e
      break
    }
  }
  // Last resort: if the model produced a shorter (but still too long) version, trim that, else trim the original.
  return { prompt: trimAtBoundary(source), shortened: true, method: source === t ? 'truncated' : 'summarized' }
}

/** Image generation (e.g. black-forest-labs/flux.2-klein-4b). Returns a JPEG data URL. */
export async function generateImage({ apiKey, model, prompt, size = 1024, steps = 4, signal }) {
  const h = headers(apiKey)
  let res
  try {
    res = await fetch(`/nvidia-genai/${model}`, {
      method: 'POST', headers: { ...h, Accept: 'application/json' }, signal,
      body: JSON.stringify({ prompt, width: size, height: size, steps }),
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new NvidiaError('Network error: could not reach the NVIDIA image API.')
  }
  if (!res.ok) throw await toError(res)
  const j = await res.json()
  const art = j.artifacts?.[0]
  if (!art?.base64) throw new NvidiaError('The model returned no image.')
  if (art.finishReason && art.finishReason !== 'SUCCESS') throw new NvidiaError(`Image was not generated (${art.finishReason}). Try a different prompt.`)
  return shrinkJpeg(art.base64)
}

/** Quick availability test for a model. */
export async function testModel(model, apiKey) {
  const t0 = performance.now()
  if (model.capabilities.image) {
    await generateImage({ apiKey, model: model.id, prompt: 'a red circle on white background', size: 512 })
    return { ok: true, ms: Math.round(performance.now() - t0), detail: 'Image generated' }
  }
  if (model.capabilities.chat) {
    const r = await chat({ apiKey, model: model.id, messages: [{ role: 'user', content: 'Reply with the single word: ready' }], maxTokens: 64, stream: false })
    return { ok: true, ms: Math.round(performance.now() - t0), detail: (r.content || r.reasoning || '(empty reply — model may be reasoning-only; it responded)').slice(0, 120) }
  }
  if (model.capabilities.embeddings) {
    const res = await post('/embeddings', { model: model.id, input: ['hello'], input_type: 'query', encoding_format: 'float' }, apiKey)
    const j = await res.json()
    return { ok: true, ms: Math.round(performance.now() - t0), detail: `Embedding returned (${j.data?.[0]?.embedding?.length ?? '?'} dims)` }
  }
  throw new NvidiaError('Testing is only supported for chat and embedding models.')
}
