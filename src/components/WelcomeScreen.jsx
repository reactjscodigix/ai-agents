import { Code2, FileText, Lightbulb, BarChart3, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'

const SUGGESTIONS = [
  { icon: Code2, title: 'Write code', text: 'Write a Python function that validates an email address, with unit tests.' },
  { icon: Lightbulb, title: 'Brainstorm', text: 'Give me 10 creative startup ideas that use AI for small manufacturers.' },
  { icon: FileText, title: 'Summarize', text: 'Explain how transformers work in simple terms, then give a short summary.' },
  { icon: BarChart3, title: 'Analyze data', text: 'What steps should I follow to analyze a CSV of monthly sales data?' },
]

export default function WelcomeScreen({ onPick, hasKey }) {
  const { settings } = useApp()
  const name = settings.userName && settings.userName !== 'You' ? settings.userName : ''
  return (
    <div className="fade-in mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center px-4 py-10 text-center">
      <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#4285f4] via-[#9b72cb] to-[#d96570] text-white shadow-lg"><Sparkles size={28} /></span>
      <h1 className="text-3xl font-medium sm:text-5xl">
        <span className="bg-gradient-to-r from-[#4285f4] via-[#9b72cb] to-[#d96570] bg-clip-text text-transparent">Hello{name ? `, ${name}` : ''}</span>
      </h1>
      <p className="mt-2 text-2xl text-mute sm:text-4xl">I'm Alpha. How can I help today?</p>
      {!hasKey && (
        <p className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-600">No API key found. Add one in Settings or in your .env file.</p>
      )}
      <div className="mt-10 grid w-full gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <button key={s.title} onClick={() => onPick(s.text)} className="group rounded-3xl bg-panel p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <s.icon size={18} className="mb-2 text-nv" />
            <div className="font-medium">{s.title}</div>
            <div className="mt-1 line-clamp-2 text-sm text-mute">{s.text}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
