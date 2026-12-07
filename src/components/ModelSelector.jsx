import { useState } from 'react'
import { ChevronDown, Check, Eye, Brain, Code2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export default function ModelSelector({ value, onChange, up = false }) {
  const { chatModels, getModel } = useApp()
  const [open, setOpen] = useState(false)
  const current = getModel(value)
  const groups = chatModels.reduce((a, m) => ((a[m.category] ||= []).push(m), a), {})

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open} className="btn btn-ghost max-w-[16rem] !px-2 !py-1.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-nv" />
        <span className="truncate">{current?.name || value || 'Select model'}</span>
        <ChevronDown size={14} className="shrink-0" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className={`fade-in absolute left-0 z-40 max-h-80 w-80 max-w-[85vw] overflow-y-auto rounded-xl border border-line bg-panel p-1 shadow-2xl ${up ? 'bottom-full mb-2' : 'top-full mt-2'}`} role="listbox">
            {chatModels.length === 0 && <p className="p-3 text-sm text-mute">No enabled chat models. Enable some in Explore Models.</p>}
            {Object.entries(groups).map(([cat, ms]) => (
              <div key={cat}>
                <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-mute">{cat}</div>
                {ms.map((m) => (
                  <button key={m.id} role="option" aria-selected={m.id === value} onClick={() => { onChange(m.id); setOpen(false) }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-hover">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{m.name}</span>
                      <span className="block truncate text-xs text-mute">{m.id}</span>
                    </span>
                    {m.capabilities.vision && <Eye size={13} className="text-mute" />}
                    {m.capabilities.reasoning && <Brain size={13} className="text-mute" />}
                    {m.capabilities.code && <Code2 size={13} className="text-mute" />}
                    {m.id === value && <Check size={15} className="text-nv" />}
                  </button>
                ))}
              </div>
            ))}
            <Link to="/models" onClick={() => setOpen(false)} className="block border-t border-line px-3 py-2 text-sm text-nv hover:underline">Manage models…</Link>
          </div>
        </>
      )}
    </div>
  )
}
