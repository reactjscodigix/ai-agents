// Vercel serverless proxy: /nvidia-api/* -> https://integrate.api.nvidia.com/v1/*
// Holds NVIDIA_API_KEY on the server so it never reaches the browser.
// If the browser sends its own Authorization header (key pasted in Settings), that one is used instead.
const BASE_CHAT = 'https://integrate.api.nvidia.com/v1'
const BASE_GENAI = 'https://ai.api.nvidia.com/v1/genai' // image generation

export default async function handler(req, res) {
  const BASE = req.query.g ? BASE_GENAI : BASE_CHAT
  const p = req.query.p
  const path = (Array.isArray(p) ? p.join('/') : p || '').replace(/^\/+/, '')
  if (!/^[\w./-]+$/.test(path) || path.includes('..')) return res.status(400).json({ error: 'Bad path' })

  const auth = req.headers.authorization || (process.env.NVIDIA_API_KEY ? `Bearer ${process.env.NVIDIA_API_KEY}` : '')
  if (!auth) return res.status(401).json({ error: { message: 'No API key: set NVIDIA_API_KEY on Vercel or paste a key in Settings.' } })

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  let upstream
  try {
    upstream = await fetch(`${BASE}/${path}`, {
      method: req.method,
      headers: { 'Content-Type': 'application/json', Authorization: auth },
      body: hasBody ? (typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {})) : undefined,
    })
  } catch {
    return res.status(502).json({ error: { message: 'Could not reach NVIDIA API.' } })
  }

  res.status(upstream.status)
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  const reader = upstream.body.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      res.write(Buffer.from(value))
    }
  } finally {
    res.end()
  }
}
