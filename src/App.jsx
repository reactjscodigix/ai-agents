import { Route, Routes } from 'react-router-dom'
import { Menu, X, CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { useApp } from './context/AppContext'
import Sidebar from './components/Sidebar'
import ChatPage from './pages/ChatPage'
import ModelsPage from './pages/ModelsPage'
import PromptLibraryPage from './pages/PromptLibraryPage'
import SettingsPage from './pages/SettingsPage'

function Toasts() {
  const { toasts, dismissToast } = useApp()
  const icon = { error: <AlertCircle size={18} className="text-red-400" />, success: <CheckCircle2 size={18} className="text-nv" />, info: <Info size={18} className="text-mute" /> }
  return (
    <div className="fixed right-4 top-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} role="alert" className="fade-in flex items-start gap-2 rounded-xl border border-line bg-panel p-3 text-sm shadow-xl">
          <span className="mt-0.5 shrink-0">{icon[t.type]}</span>
          <span className="flex-1 break-words">{t.message}</span>
          <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-mute hover:text-fg"><X size={16} /></button>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const { sidebarOpen, setSidebarOpen } = useApp()
  return (
    <div className="flex h-full overflow-hidden bg-bg text-fg">
      <Sidebar />
      <main className="relative flex min-w-0 flex-1 flex-col">
        {!sidebarOpen && (
          <button onClick={() => setSidebarOpen(true)} aria-label="Open sidebar" className="btn btn-ghost absolute left-3 top-3 z-20 !p-2">
            <Menu size={20} />
          </button>
        )}
        <Routes>
          <Route path="/" element={<ChatPage />} />
          <Route path="/c/:id" element={<ChatPage />} />
          <Route path="/models" element={<ModelsPage />} />
          <Route path="/prompts" element={<PromptLibraryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<ChatPage />} />
        </Routes>
      </main>
      <Toasts />
    </div>
  )
}
