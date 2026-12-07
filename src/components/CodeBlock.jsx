import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

function textOf(node) {
  if (node == null) return ''
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join('')
  return textOf(node.props?.children)
}

export default function CodeBlock({ children, className }) {
  const [copied, setCopied] = useState(false)
  const lang = /language-(\w+)/.exec(className || '')?.[1] || 'text'
  const copy = async () => {
    await navigator.clipboard.writeText(textOf(children).replace(/\n$/, ''))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="my-3 overflow-hidden rounded-xl border border-line bg-code">
      <div className="flex items-center justify-between border-b border-line px-4 py-1.5 text-xs text-mute">
        <span>{lang}</span>
        <button onClick={copy} className="flex items-center gap-1 hover:text-fg">
          {copied ? <><Check size={13} className="text-nv" /> Copied</> : <><Copy size={13} /> Copy code</>}
        </button>
      </div>
      <pre className="overflow-x-auto p-4"><code className={className}>{children}</code></pre>
    </div>
  )
}
