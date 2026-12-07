import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Star, Pencil, Trash2, Play, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PROMPT_CATEGORIES } from '../data/defaultPrompts'

function PromptForm({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial || { title: '', category: PROMPT_CATEGORIES[0], text: '' })
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f) }} onClick={(e) => e.stopPropagation()} className="fade-in w-full max-w-lg space-y-3 rounded-2xl border border-line bg-side p-5">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{initial ? 'Edit prompt' : 'New prompt'}</h2><button type="button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <input required autoFocus className="input" placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{PROMPT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <textarea required className="input" rows={7} placeholder="Prompt text" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button><button className="btn btn-primary">Save</button></div>
      </form>
    </div>
  )
}

export default function PromptLibraryPage() {
  const { prompts, addPrompt, updatePrompt, deletePrompt, setDraft, toast } = useApp()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [favOnly, setFavOnly] = useState(false)
  const [form, setForm] = useState(null) // null | {} (new) | prompt (edit)

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return prompts
      .filter((p) => (cat === 'All' || p.category === cat) && (!favOnly || p.favorite) && (!s || `${p.title} ${p.text}`.toLowerCase().includes(s)))
      .sort((a, b) => Number(b.favorite) - Number(a.favorite))
  }, [prompts, q, cat, favOnly])

  const use = (p) => { setDraft(p.text); navigate('/') }
  const save = (f) => {
    if (f.id) updatePrompt(f.id, { title: f.title, category: f.category, text: f.text })
    else addPrompt({ title: f.title, category: f.category, text: f.text })
    setForm(null)
    toast('Prompt saved.', 'success')
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-6 pt-16 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-2xl font-semibold">Prompt Library</h1><p className="text-sm text-mute">{prompts.length} saved prompts</p></div>
          <button onClick={() => setForm({})} className="btn btn-primary"><Plus size={16} /> New prompt</button>
        </div>
        <div className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search prompts" aria-label="Search prompts" className="input !pl-9" />
          </div>
          <button onClick={() => setFavOnly(!favOnly)} className={`btn btn-outline ${favOnly ? '!border-nv !text-nv' : ''}`}><Star size={15} fill={favOnly ? 'currentColor' : 'none'} /> <span className="hidden sm:inline">Favorites</span></button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {['All', ...PROMPT_CATEGORIES].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1 text-sm ${cat === c ? 'border-nv bg-nv/15 text-nv' : 'border-line text-mute hover:text-fg'}`}>{c}</button>
          ))}
        </div>
        {list.length === 0 ? (
          <p className="mt-16 text-center text-mute">{prompts.length ? 'No prompts match your filters.' : 'No prompts yet. Create your first one!'}</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {list.map((p) => (
              <div key={p.id} className="flex flex-col rounded-2xl border border-line bg-side p-4 transition-colors hover:border-nv/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><h3 className="truncate font-semibold">{p.title}</h3><span className="text-xs text-mute">{p.category}</span></div>
                  <button onClick={() => updatePrompt(p.id, { favorite: !p.favorite })} aria-label="Toggle favorite" className={p.favorite ? 'text-nv' : 'text-mute hover:text-fg'}><Star size={17} fill={p.favorite ? 'currentColor' : 'none'} /></button>
                </div>
                <p className="mt-2 line-clamp-4 flex-1 whitespace-pre-wrap text-sm text-mute">{p.text}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => use(p)} className="btn btn-primary !py-1.5"><Play size={13} /> Use</button>
                  <button onClick={() => setForm(p)} className="btn btn-outline !py-1.5" aria-label="Edit"><Pencil size={13} /></button>
                  <button onClick={() => window.confirm(`Delete "${p.title}"?`) && deletePrompt(p.id)} className="btn btn-outline !py-1.5 text-red-400" aria-label="Delete"><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {form && <PromptForm initial={form.id ? form : null} onSave={save} onClose={() => setForm(null)} />}
    </div>
  )
}
