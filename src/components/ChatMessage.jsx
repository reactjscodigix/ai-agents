import { memo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Copy, Check, RefreshCw, Pencil, ThumbsUp, ThumbsDown, Sparkles, FileText, ChevronDown, ChevronRight, AlertTriangle, Download } from 'lucide-react'
import CodeBlock from './CodeBlock'

const mdComponents = {
  pre: ({ children }) => {
    const code = children?.props
    return <CodeBlock className={code?.className}>{code?.children}</CodeBlock>
  },
  a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer noopener">{children}</a>,
}

function Markdown({ text }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]} components={mdComponents}>
        {text}
      </ReactMarkdown>
    </div>
  )
}

const IconBtn = ({ icon: Icon, label, onClick, active }) => (
  <button onClick={onClick} aria-label={label} title={label} className={`rounded-full p-1.5 transition-colors hover:bg-hover ${active ? 'text-nv' : 'text-mute hover:text-fg'}`}>
    <Icon size={15} />
  </button>
)

function ChatMessage({ msg, isLast, busy, onRegenerate, onEdit, onFeedback }) {
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(msg.content)
  const [showThink, setShowThink] = useState(false)
  const isUser = msg.role === 'user'

  const copy = async () => {
    await navigator.clipboard.writeText(msg.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  if (isUser) {
    return (
      <div className="fade-in flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%]">
          {msg.attachments?.length > 0 && (
            <div className="mb-2 flex flex-wrap justify-end gap-2">
              {msg.attachments.map((a, i) =>
                a.kind === 'image' && a.preview ? (
                  <img key={i} src={a.preview} alt={a.name} className="h-24 w-24 rounded-xl border border-line object-cover" />
                ) : (
                  <span key={i} className="flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 text-xs"><FileText size={13} className="text-nv" />{a.name}</span>
                ),
              )}
            </div>
          )}
          {editing ? (
            <div className="rounded-3xl border border-nv bg-panel p-3">
              <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={Math.min(10, text.split('\n').length + 1)} className="w-full resize-none bg-transparent text-sm outline-none" />
              <div className="mt-2 flex justify-end gap-2">
                <button className="btn btn-ghost !py-1" onClick={() => { setEditing(false); setText(msg.content) }}>Cancel</button>
                <button className="btn btn-primary !py-1" disabled={!text.trim()} onClick={() => { setEditing(false); onEdit(msg.id, text.trim()) }}>Save & resend</button>
              </div>
            </div>
          ) : (
            <div className="group">
              <div className="whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-nv/15 px-4 py-2.5 text-[0.95rem] leading-relaxed">{msg.content}</div>
              {!busy && (
                <div className="mt-1 flex justify-end gap-0.5 opacity-100 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100">
                  <IconBtn icon={copied ? Check : Copy} label="Copy" onClick={copy} active={copied} />
                  <IconBtn icon={Pencil} label="Edit prompt" onClick={() => { setText(msg.content); setEditing(true) }} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  const waiting = msg.streaming && !msg.content && !msg.reasoning
  return (
    <div className="fade-in flex gap-3">
      <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#4285f4] via-[#9b72cb] to-[#d96570] text-white"><Sparkles size={16} /></span>
      <div className="min-w-0 flex-1">
        {msg.reasoning && (
          <div className="mb-2">
            <button onClick={() => setShowThink(!showThink)} className="flex items-center gap-1 text-xs text-mute hover:text-fg">
              {showThink ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              {msg.streaming && !msg.content ? 'Thinking…' : 'Reasoning'}
            </button>
            {showThink && <div className="mt-1 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-line bg-panel p-3 text-xs text-mute">{msg.reasoning}</div>}
          </div>
        )}
        {msg.kind === 'image' && msg.image && (
          <div className="mb-2 w-fit max-w-full">
            <img src={msg.image} alt={msg.prompt} className="max-h-[28rem] max-w-full rounded-2xl border border-line shadow-md" />
            <a href={msg.image} download={`alpha-image-${msg.id}.jpg`} className="mt-2 inline-flex items-center gap-1 text-xs text-nv hover:underline"><Download size={13} /> Download</a>
          </div>
        )}
        {msg.kind === 'image' && msg.promptUsed && (
          <details className="mb-2 text-xs text-mute">
            <summary className="cursor-pointer">Your long prompt was {msg.promptMethod === 'truncated' ? 'trimmed' : 'condensed'} to fit the model's 800-character limit — view</summary>
            <p className="mt-1 whitespace-pre-wrap rounded-xl border border-line bg-panel p-2">{msg.promptUsed}</p>
          </details>
        )}
        {msg.kind === 'image' && msg.streaming && <p className="py-2 text-sm text-mute">Creating your image… this can take a few seconds.</p>}
        {waiting ? (
          <div className="flex gap-1 py-3" aria-label="Loading response">
            {[0, 1, 2].map((i) => <span key={i} className="dot h-2 w-2 rounded-full bg-nv" style={{ animationDelay: `${i * 0.15}s` }} />)}
          </div>
        ) : msg.kind === 'image' ? null : (
          <div className={msg.streaming ? 'cursor' : ''}><Markdown text={msg.content} /></div>
        )}
        {!msg.streaming && !msg.content && !msg.error && !msg.stopped && msg.kind !== 'image' && (
          <p className="text-sm text-mute">The model returned an empty reply{msg.finish === 'length' ? ' (hit the max token limit while reasoning — raise Max tokens in Settings)' : ''}.</p>
        )}
        {msg.finish === 'length' && msg.content && (
          <p className="mt-2 flex items-center gap-1 text-xs text-amber-600"><AlertTriangle size={13} /> Reply cut off at the max token limit.</p>
        )}
        {msg.error && <p className="mt-2 flex items-start gap-1.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-2 text-sm text-red-500"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{msg.error}</p>}
        {msg.stopped && <p className="mt-1 text-xs text-mute">Generation stopped.</p>}
        {!msg.streaming && (
          <div className="mt-2 flex flex-wrap items-center gap-0.5">
            {msg.content && <IconBtn icon={copied ? Check : Copy} label="Copy response" onClick={copy} active={copied} />}
            {isLast && !busy && <IconBtn icon={RefreshCw} label="Regenerate" onClick={onRegenerate} />}
            {msg.content && <IconBtn icon={ThumbsUp} label="Good response" onClick={() => onFeedback(msg.id, 'up')} active={msg.feedback === 'up'} />}
            {msg.content && <IconBtn icon={ThumbsDown} label="Bad response" onClick={() => onFeedback(msg.id, 'down')} active={msg.feedback === 'down'} />}
            <span className="ml-2 truncate text-xs text-mute">
              {msg.model}
              {msg.usage && ` · ${msg.usage.prompt_tokens ?? '?'} in / ${msg.usage.completion_tokens ?? '?'} out · ${msg.usage.total_tokens ?? '?'} tokens`}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default memo(ChatMessage)
