import { useRef, useState } from 'react'
import { Eye, EyeOff, Moon, Sun, Download, Upload, Trash2, ShieldAlert } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { download, exportAllJSON } from '../utils/exportChat'
import { hasEnvKey } from '../services/nvidiaService'

const Section = ({ title, children }) => (
  <section className="rounded-3xl border border-line bg-panel p-5">
    <h2 className="mb-4 font-semibold">{title}</h2>
    <div className="space-y-4">{children}</div>
  </section>
)
const Row = ({ label, hint, children }) => (
  <div><label className="mb-1 block text-sm font-medium">{label}</label>{children}{hint && <p className="mt-1 text-xs text-mute">{hint}</p>}</div>
)

export default function SettingsPage() {
  const { settings, updateSettings, chatModels, conversations, clearAllConversations, importConversations, prompts, toast } = useApp()
  const [showKey, setShowKey] = useState(false)
  const importRef = useRef(null)

  const exportSettings = () => {
    const { apiKey, ...safe } = settings // never export the API key
    download('alpha-settings.json', JSON.stringify({ settings: safe, prompts }, null, 2), 'application/json')
  }
  const importFile = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const j = JSON.parse(await file.text())
      importConversations(Array.isArray(j) ? j : [j])
      toast(`Imported conversations from ${file.name}.`, 'success')
    } catch {
      toast('Could not read that file. Expecting an exported chat JSON.', 'error')
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6 pt-16 sm:px-6">
        <h1 className="text-2xl font-semibold">Settings</h1>

        <Section title="Profile">
          <Row label="Display name"><input className="input" value={settings.userName} onChange={(e) => updateSettings({ userName: e.target.value })} /></Row>
        </Section>

        <Section title="NVIDIA API">
          <Row label="API key" hint={hasEnvKey() ? 'Using VITE_NVIDIA_API_KEY from .env unless you enter a key here.' : 'No key in .env — enter one here (stored in this browser only).'}>
            <div className="flex gap-2">
              <input type={showKey ? 'text' : 'password'} autoComplete="off" spellCheck="false" className="input" placeholder={hasEnvKey() ? '•••••••• (from .env)' : 'nvapi-…'} value={settings.apiKey} onChange={(e) => updateSettings({ apiKey: e.target.value })} />
              <button onClick={() => setShowKey(!showKey)} className="btn btn-outline" aria-label="Toggle key visibility">{showKey ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
          </Row>
          <p className="flex gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700">
            <ShieldAlert size={16} className="shrink-0" />
            Local prototype only. Keys in VITE_ variables are bundled into browser code, and a key saved here sits in localStorage. Never deploy publicly with a private key — use a secure server-side proxy.
          </p>
        </Section>

        <Section title="Model & generation">
          <Row label="Default model">
            <select className="input" value={settings.defaultModel} onChange={(e) => updateSettings({ defaultModel: e.target.value })}>
              {chatModels.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Row>
          <Row label={`Temperature: ${settings.temperature}`} hint="Lower = focused, higher = creative.">
            <input type="range" min="0" max="2" step="0.1" value={settings.temperature} onChange={(e) => updateSettings({ temperature: +e.target.value })} className="w-full accent-[var(--c-accent)]" />
          </Row>
          <Row label="Maximum output tokens" hint="Reasoning models spend tokens thinking — use 2048+ for them.">
            <input type="number" min="16" max="32768" className="input" value={settings.maxTokens} onChange={(e) => updateSettings({ maxTokens: Math.max(16, Math.min(32768, +e.target.value || 1024)) })} />
          </Row>
          <Row label="System prompt"><textarea rows={3} className="input" value={settings.systemPrompt} onChange={(e) => updateSettings({ systemPrompt: e.target.value })} /></Row>
          <label className="flex cursor-pointer items-center justify-between text-sm font-medium">
            Stream responses
            <input type="checkbox" className="h-4 w-4 accent-[var(--c-accent)]" checked={settings.stream} onChange={(e) => updateSettings({ stream: e.target.checked })} />
          </label>
        </Section>

        <Section title="Appearance">
          <div className="grid grid-cols-2 gap-3">
            {[['dark', 'Dark', Moon], ['light', 'Light', Sun]].map(([k, l, Icon]) => (
              <button key={k} onClick={() => updateSettings({ theme: k })} className={`btn btn-outline !rounded-full !py-3 ${settings.theme === k ? '!border-nv !text-nv' : ''}`}><Icon size={16} /> {l}</button>
            ))}
          </div>
        </Section>

        <Section title="Data">
          <p className="text-sm text-mute">{conversations.length} conversations · {prompts.length} prompts stored in this browser.</p>
          <div className="flex flex-wrap gap-2">
            <button disabled={!conversations.length} onClick={() => exportAllJSON(conversations)} className="btn btn-outline"><Download size={15} /> Export all chats</button>
            <button onClick={() => importRef.current.click()} className="btn btn-outline"><Upload size={15} /> Import chats</button>
            <input ref={importRef} type="file" accept=".json" hidden onChange={importFile} />
            <button onClick={exportSettings} className="btn btn-outline"><Download size={15} /> Export settings</button>
            <button disabled={!conversations.length} onClick={() => { if (window.confirm('Delete ALL conversations? This cannot be undone.')) { clearAllConversations(); toast('All chat history deleted.') } }} className="btn btn-outline text-red-500"><Trash2 size={15} /> Clear history</button>
          </div>
        </Section>
      </div>
    </div>
  )
}
