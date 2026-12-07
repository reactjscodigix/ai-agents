import { useMemo, useState } from 'react'
import { NavLink, useNavigate, useMatch } from 'react-router-dom'
import {
  Plus, Search, PanelLeftClose, MessageSquare, Pin, Archive, Boxes, BookMarked, Settings,
  MoreHorizontal, Pencil, Trash2, Download, FileText, ChevronDown, ChevronRight, PinOff, ArchiveRestore, Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { exportJSON, exportMarkdown } from '../utils/exportChat'

function ConvItem({ c, active, onOpen }) {
  const { updateConversation, deleteConversation, toast } = useApp()
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(c.title)

  const commit = () => {
    setRenaming(false)
    if (name.trim() && name.trim() !== c.title) updateConversation(c.id, { title: name.trim() })
  }
  const act = (fn) => () => { setMenu(false); fn() }

  return (
    <div className={`group relative flex items-center rounded-full ${active ? 'bg-hover' : 'hover:bg-hover'}`}>
      {renaming ? (
        <input
          autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setName(c.title); setRenaming(false) } }}
          className="input m-1 !py-1"
        />
      ) : (
        <button onClick={() => onOpen(c.id)} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm">
          {c.pinned ? <Pin size={14} className="shrink-0 text-nv" /> : <MessageSquare size={14} className="shrink-0 text-mute" />}
          <span className="truncate">{c.title}</span>
        </button>
      )}
      {!renaming && (
        <button
          onClick={() => setMenu((v) => !v)} aria-label="Conversation options"
          className={`mr-1 rounded-md p-1 text-mute hover:text-fg ${menu ? 'opacity-100' : 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100'}`}
        >
          <MoreHorizontal size={16} />
        </button>
      )}
      {menu && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
          <div className="fade-in absolute right-1 top-9 z-40 w-44 rounded-2xl border border-line bg-panel p-1 text-sm shadow-xl">
            <MenuBtn icon={Pencil} onClick={act(() => { setName(c.title); setRenaming(true) })}>Rename</MenuBtn>
            <MenuBtn icon={c.pinned ? PinOff : Pin} onClick={act(() => updateConversation(c.id, { pinned: !c.pinned }))}>{c.pinned ? 'Unpin' : 'Pin'}</MenuBtn>
            <MenuBtn icon={c.archived ? ArchiveRestore : Archive} onClick={act(() => updateConversation(c.id, { archived: !c.archived }))}>{c.archived ? 'Unarchive' : 'Archive'}</MenuBtn>
            <MenuBtn icon={FileText} onClick={act(() => exportMarkdown(c))}>Export Markdown</MenuBtn>
            <MenuBtn icon={Download} onClick={act(() => exportJSON(c))}>Export JSON</MenuBtn>
            <MenuBtn icon={Trash2} danger onClick={act(() => {
              if (!window.confirm(`Delete "${c.title}"?`)) return
              deleteConversation(c.id)
              if (active) navigate('/')
              toast('Conversation deleted.')
            })}>Delete</MenuBtn>
          </div>
        </>
      )}
    </div>
  )
}

const MenuBtn = ({ icon: Icon, children, onClick, danger }) => (
  <button onClick={onClick} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-hover ${danger ? 'text-red-500' : ''}`}>
    <Icon size={14} /> {children}
  </button>
)

function Section({ title, icon: Icon, items, activeId, onOpen, collapsible, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  if (!items.length) return null
  return (
    <div className="mt-3">
      <button
        onClick={() => collapsible && setOpen(!open)}
        className="flex w-full items-center gap-1.5 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-mute"
      >
        {collapsible && (open ? <ChevronDown size={12} /> : <ChevronRight size={12} />)}
        <Icon size={12} /> {title} <span className="font-normal">({items.length})</span>
      </button>
      {open && items.map((c) => <ConvItem key={c.id} c={c} active={c.id === activeId} onOpen={onOpen} />)}
    </div>
  )
}

export default function Sidebar() {
  const { conversations, sidebarOpen, setSidebarOpen, settings, setDraft } = useApp()
  const navigate = useNavigate()
  const params = useMatch('/c/:id')
  const activeId = params?.params.id
  const [q, setQ] = useState('')

  const { pinned, recent, archived } = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = conversations
      .filter((c) => !s || c.title.toLowerCase().includes(s) || c.messages.some((m) => m.content?.toLowerCase().includes(s)))
      .sort((a, b) => b.updatedAt - a.updatedAt)
    return {
      pinned: list.filter((c) => c.pinned && !c.archived),
      recent: list.filter((c) => !c.pinned && !c.archived),
      archived: list.filter((c) => c.archived),
    }
  }, [conversations, q])

  const closeOnMobile = () => { if (window.innerWidth < 1024) setSidebarOpen(false) }
  const open = (id) => { navigate(`/c/${id}`); closeOnMobile() }
  const newChat = () => { setDraft(''); navigate('/'); closeOnMobile() }
  const navCls = ({ isActive }) =>
    `flex items-center gap-3 rounded-full px-3 py-2 text-sm transition-colors ${isActive ? 'bg-hover text-fg' : 'text-mute hover:bg-hover hover:text-fg'}`
  const none = !pinned.length && !recent.length && !archived.length

  return (
    <>
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-line bg-side transition-all duration-300 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:-ml-72'
        }`}
      >
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-[#4285f4] via-[#9b72cb] to-[#d96570] text-white"><Sparkles size={18} /></span>
            <span className="text-lg tracking-tight">Alpha</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} aria-label="Collapse sidebar" className="btn btn-ghost !p-2"><PanelLeftClose size={18} /></button>
        </div>

        <div className="space-y-2 px-3">
          <button onClick={newChat} className="btn btn-primary w-full !rounded-full"><Plus size={16} /> New Chat</button>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" className="input !rounded-full !pl-9" />
          </div>
        </div>

        <div className="mt-2 min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          <Section title="Pinned" icon={Pin} items={pinned} activeId={activeId} onOpen={open} />
          <Section title="Recent" icon={MessageSquare} items={recent} activeId={activeId} onOpen={open} />
          <Section title="Archived" icon={Archive} items={archived} activeId={activeId} onOpen={open} collapsible defaultOpen={false} />
          {none && (
            <p className="px-3 py-8 text-center text-sm text-mute">{q ? 'No chats match your search.' : 'No conversations yet. Start a new chat!'}</p>
          )}
        </div>

        <nav className="space-y-0.5 border-t border-line p-2" onClick={closeOnMobile}>
          <NavLink to="/models" className={navCls}><Boxes size={16} /> Explore Models</NavLink>
          <NavLink to="/prompts" className={navCls}><BookMarked size={16} /> Prompt Library</NavLink>
          <NavLink to="/settings" className={navCls}><Settings size={16} /> Settings</NavLink>
        </nav>
        <NavLink to="/settings" onClick={closeOnMobile} className="m-2 mt-0 flex items-center gap-3 rounded-full p-2 hover:bg-hover">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-nv/20 text-sm font-semibold text-nv">
            {(settings.userName || 'U')[0].toUpperCase()}
          </span>
          <span className="min-w-0 text-sm">
            <span className="block truncate font-medium">{settings.userName || 'You'}</span>
            <span className="block text-xs text-mute">Local profile</span>
          </span>
        </NavLink>
      </aside>
    </>
  )
}
