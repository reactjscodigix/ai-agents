import { FileText, Loader2, X, AlertCircle, CheckCircle2 } from 'lucide-react'

// Shows pending attachments with preview, status and remove button.
export default function FileUpload({ items, onRemove, visionOk }) {
  if (!items.length) return null
  return (
    <div className="flex flex-wrap gap-2 px-3 pt-3">
      {items.map((a) => (
        <div key={a.id} className={`relative flex max-w-[15rem] items-center gap-2 rounded-xl border bg-panel p-2 pr-7 text-xs ${a.status === 'error' ? 'border-red-500/50' : 'border-line'}`}>
          {a.kind === 'image' && a.preview ? (
            <img src={a.preview} alt="" className="h-9 w-9 rounded-md object-cover" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-md bg-hover"><FileText size={16} className="text-nv" /></span>
          )}
          <span className="min-w-0">
            <span className="block truncate font-medium">{a.name}</span>
            <span className="flex items-center gap-1 text-mute">
              {a.status === 'processing' && <><Loader2 size={11} className="animate-spin" /> Reading…</>}
              {a.status === 'ready' && a.kind === 'image' && !visionOk && <><AlertCircle size={11} className="text-amber-400" /> Model can't read images</>}
              {a.status === 'ready' && !(a.kind === 'image' && !visionOk) && <><CheckCircle2 size={11} className="text-nv" /> {a.kind === 'text' ? `${a.text.length.toLocaleString()} chars${a.truncated ? ' (truncated)' : ''}` : 'Ready'}</>}
              {a.status === 'error' && <span className="truncate text-red-400" title={a.error}>{a.error}</span>}
            </span>
          </span>
          <button onClick={() => onRemove(a.id)} aria-label={`Remove ${a.name}`} className="absolute right-1.5 top-1.5 text-mute hover:text-fg"><X size={14} /></button>
        </div>
      ))}
    </div>
  )
}
