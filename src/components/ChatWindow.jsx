import { useEffect, useRef } from 'react'
import ChatMessage from './ChatMessage'

export default function ChatWindow({ messages, busy, onRegenerate, onEdit, onFeedback }) {
  const ref = useRef(null)
  const stick = useRef(true)

  const onScroll = () => {
    const el = ref.current
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
  }
  useEffect(() => {
    if (stick.current && ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [messages])
  useEffect(() => { stick.current = true }, [messages.length])

  return (
    <div ref={ref} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 pt-16">
        {messages.map((m, i) => (
          <ChatMessage key={m.id} msg={m} busy={busy} isLast={i === messages.length - 1}
            onRegenerate={onRegenerate} onEdit={onEdit} onFeedback={onFeedback} />
        ))}
      </div>
    </div>
  )
}
