export function download(filename, text, mime = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const safe = (s) => (s || 'chat').replace(/[^\w\- ]+/g, '').trim().slice(0, 50) || 'chat'

// Strip bulky image data from exports
const clean = (c) => ({
  ...c,
  messages: c.messages.map((m) => ({
    ...m,
    attachments: m.attachments?.map(({ preview, ...a }) => a),
  })),
})

export function exportJSON(conv) {
  download(`${safe(conv.title)}.json`, JSON.stringify(clean(conv), null, 2), 'application/json')
}

export function toMarkdown(conv) {
  const lines = [`# ${conv.title}`, '', `_Exported ${new Date().toLocaleString()}_`, '']
  for (const m of conv.messages) {
    lines.push(`## ${m.role === 'user' ? 'You' : `Assistant${m.model ? ` (${m.model})` : ''}`}`, '')
    if (m.attachments?.length) lines.push(`_Attachments: ${m.attachments.map((a) => a.name).join(', ')}_`, '')
    lines.push(m.content || '', '')
  }
  return lines.join('\n')
}

export function exportMarkdown(conv) {
  download(`${safe(conv.title)}.md`, toMarkdown(conv), 'text/markdown')
}

export function exportAllJSON(conversations) {
  download('nvidia-chat-history.json', JSON.stringify(conversations.map(clean), null, 2), 'application/json')
}
