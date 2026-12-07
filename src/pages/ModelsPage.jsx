import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { CATEGORIES } from '../data/models'
import ModelCard from '../components/ModelCard'

const CAP_OPTS = [['chat', 'Chat'], ['vision', 'Image input'], ['reasoning', 'Reasoning'], ['code', 'Code'], ['embeddings', 'Embeddings']]

function AddModel({ onClose }) {
  const { addCustomModel } = useApp()
  const [f, setF] = useState({ id: '', name: '', category: 'General AI', description: '', capabilities: { chat: true } })
  const submit = (e) => {
    e.preventDefault()
    if (!f.id.trim()) return
    addCustomModel({ ...f, id: f.id.trim() })
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="fade-in w-full max-w-md space-y-3 rounded-3xl border border-line bg-panel p-5">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Add custom model</h2><button type="button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="text-xs text-mute">Enter an exact model ID from build.nvidia.com (e.g. <code>org/model-name</code>). Use the Test button afterwards to confirm it works.</p>
        <input required autoFocus className="input" placeholder="Model ID (org/model-name)" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} />
        <input className="input" placeholder="Display name (optional)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <textarea className="input" rows={2} placeholder="Description (optional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="flex flex-wrap gap-3 text-sm">
          {CAP_OPTS.map(([k, l]) => (
            <label key={k} className="flex items-center gap-1.5"><input type="checkbox" className="accent-[var(--c-accent)]" checked={!!f.capabilities[k]} onChange={(e) => setF({ ...f, capabilities: { ...f.capabilities, [k]: e.target.checked } })} />{l}</label>
          ))}
        </div>
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button><button className="btn btn-primary">Add model</button></div>
      </form>
    </div>
  )
}

export default function ModelsPage() {
  const { models, settings, createConversation } = useApp()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [adding, setAdding] = useState(false)

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return models.filter((m) => (cat === 'All' || m.category === cat) && (!s || `${m.name} ${m.id} ${m.description}`.toLowerCase().includes(s)))
  }, [models, q, cat])

  const use = (m) => { const c = createConversation(m.id); navigate(`/c/${c.id}`) }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 pt-16 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-2xl font-semibold">Explore Models</h1><p className="text-sm text-mute">{models.filter((m) => m.enabled).length} of {models.length} models enabled</p></div>
          <button onClick={() => setAdding(true)} className="btn btn-primary !rounded-full"><Plus size={16} /> Add custom model</button>
        </div>
        <p className="mt-3 rounded-2xl border border-line bg-panel p-3 text-xs text-mute">
          Model IDs come from the NVIDIA catalog API. Descriptions and capability tags are inferred from model names — use <b>Test</b> to confirm a model is actually available on your account.
        </p>
        <div className="relative mt-4">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search models" aria-label="Search models" className="input !rounded-full !pl-9" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {['All', ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1 text-sm transition-colors ${cat === c ? 'border-nv bg-nv/15 text-nv' : 'border-line text-mute hover:text-fg'}`}>{c}</button>
          ))}
        </div>
        {list.length === 0 ? (
          <div className="mt-16 text-center text-mute">
            <p>No models found{cat !== 'All' ? ` in "${cat}"` : ''}.</p>
            <button onClick={() => setAdding(true)} className="mt-2 text-nv hover:underline">Add a custom model ID</button>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((m) => <ModelCard key={m.id} model={m} isDefault={settings.defaultModel === m.id} onUse={use} />)}
          </div>
        )}
      </div>
      {adding && <AddModel onClose={() => setAdding(false)} />}
    </div>
  )
}
