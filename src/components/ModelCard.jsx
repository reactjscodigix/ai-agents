import { useState } from 'react'
import { Check, FlaskConical, Loader2, MessageSquare, Trash2, Eye, Brain, Code2, Binary, AlertCircle, CheckCircle2 } from 'lucide-react'
import { testModel } from '../services/nvidiaService'
import { useApp } from '../context/AppContext'

const CAPS = [
  ['chat', 'Chat', MessageSquare], ['vision', 'Image input', Eye], ['reasoning', 'Reasoning', Brain],
  ['code', 'Code', Code2], ['embeddings', 'Embeddings', Binary], ['image', 'Image output', Eye],
]

export default function ModelCard({ model, isDefault, onUse }) {
  const { toggleModel, removeCustomModel, updateSettings, apiKey, toast } = useApp()
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState(null)

  const test = async () => {
    setTesting(true)
    setResult(null)
    try {
      setResult(await testModel(model, apiKey))
    } catch (e) {
      setResult({ ok: false, detail: e.message })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className={`flex flex-col rounded-2xl border bg-side p-4 transition-colors ${model.enabled ? 'border-line hover:border-nv/50' : 'border-line opacity-60'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{model.name}</h3>
          <p className="truncate text-xs text-mute" title={model.id}>{model.id}</p>
        </div>
        <label className="relative inline-flex shrink-0 cursor-pointer items-center" title={model.enabled ? 'Disable' : 'Enable'}>
          <input type="checkbox" className="peer sr-only" checked={model.enabled} onChange={() => toggleModel(model.id)} aria-label={`Enable ${model.name}`} />
          <span className="h-5 w-9 rounded-full bg-line transition-colors peer-checked:bg-nv" />
          <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
        </label>
      </div>
      <span className="mt-2 w-fit rounded-md bg-hover px-2 py-0.5 text-xs text-mute">{model.category}{model.custom ? ' · custom' : ''}</span>
      <p className="mt-3 flex-1 text-sm text-mute">{model.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {CAPS.filter(([k]) => model.capabilities[k]).map(([k, label, Icon]) => (
          <span key={k} className="flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs"><Icon size={11} className="text-nv" />{label}</span>
        ))}
      </div>
      {result && (
        <p className={`mt-3 flex items-start gap-1.5 break-words rounded-lg p-2 text-xs ${result.ok ? 'bg-nv/10 text-nv' : 'bg-red-500/10 text-red-400'}`}>
          {result.ok ? <CheckCircle2 size={14} className="mt-0.5 shrink-0" /> : <AlertCircle size={14} className="mt-0.5 shrink-0" />}
          <span>{result.ok ? `Works · ${result.ms} ms · ${result.detail}` : result.detail}</span>
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {model.capabilities.chat && (
          <button disabled={!model.enabled} onClick={() => onUse(model)} className="btn btn-primary !py-1.5">Chat</button>
        )}
        {model.capabilities.chat && (
          <button disabled={!model.enabled || isDefault} onClick={() => { updateSettings({ defaultModel: model.id }); toast(`${model.name} is now the default model.`, 'success') }} className="btn btn-outline !py-1.5">
            {isDefault ? <><Check size={14} /> Default</> : 'Set default'}
          </button>
        )}
        <button onClick={test} disabled={testing || !model.enabled || (!model.capabilities.chat && !model.capabilities.embeddings && !model.capabilities.image)} className="btn btn-outline !py-1.5">
          {testing ? <Loader2 size={14} className="animate-spin" /> : <FlaskConical size={14} />} Test
        </button>
        {model.custom && <button onClick={() => removeCustomModel(model.id)} className="btn btn-ghost !py-1.5 text-red-400" aria-label="Remove custom model"><Trash2 size={14} /></button>}
      </div>
    </div>
  )
}
