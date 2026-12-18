import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Square, Paperclip, ImagePlus, Mic, Palette } from 'lucide-react'
import ModelSelector from './ModelSelector'
import FileUpload from './FileUpload'
import { ACCEPT, parseFile } from '../utils/fileParser'
import { uid } from '../utils/storage'
import { useApp } from '../context/AppContext'

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export default function ChatInput({ canImage, text, setText, onSend, onStop, busy, modelId, onModelChange }) {
  const { getModel, toast } = useApp()
  const [files, setFiles] = useState([])
  const [imageMode, setImageMode] = useState(false)
  const [listening, setListening] = useState(false)
  const taRef = useRef(null)
  const fileRef = useRef(null)
  const imgRef = useRef(null)
  const recRef = useRef(null)
  const model = getModel(modelId)
  const visionOk = !!model?.capabilities.vision
  const processing = files.some((f) => f.status === 'processing')
  const hasImage = files.some((f) => f.kind === 'image' && f.status === 'ready')

  useEffect(() => {
    const el = taRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }, [text])

  const addFiles = async (list) => {
    for (const file of Array.from(list)) {
      const id = uid()
      const isImg = /\.(png|jpe?g)$/i.test(file.name)
      setFiles((f) => [...f, { id, name: file.name, kind: isImg ? 'image' : 'text', status: 'processing' }])
      try {
        const r = await parseFile(file)
        setFiles((f) => f.map((x) => (x.id === id ? { ...x, ...r, status: 'ready' } : x)))
      } catch (e) {
        setFiles((f) => f.map((x) => (x.id === id ? { ...x, status: 'error', error: e.message } : x)))
      }
    }
  }

  const canSend = (imageMode ? text.trim() : text.trim() || files.some((f) => f.status === 'ready')) && !processing && !busy

  const submit = () => {
    if (!canSend) return
    if (imageMode) {
      onSend(text.trim(), [], 'image')
      return
    }
    if (hasImage && !visionOk) {
      return toast(`"${model?.name}" can't analyze images. Pick a Vision model (e.g. Gemma 3 or Nemotron VL) or remove the image.`, 'error')
    }
    const ready = files.filter((f) => f.status === 'ready').map(({ id, status, ...a }) => a)
    onSend(text.trim(), ready)
    setFiles([])
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() }
  }

  const toggleMic = () => {
    if (!SR) return toast('Speech recognition is not supported in this browser (try Chrome or Edge).', 'error')
    if (listening) { recRef.current?.stop(); return }
    const rec = new SR()
    rec.lang = navigator.language || 'en-US'
    rec.interimResults = false
    rec.onresult = (e) => setText((t) => (t ? t + ' ' : '') + Array.from(e.results).map((r) => r[0].transcript).join(' '))
    rec.onerror = (e) => { toast(`Microphone error: ${e.error}`, 'error'); setListening(false) }
    rec.onend = () => setListening(false)
    recRef.current = rec
    rec.start()
    setListening(true)
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-3 sm:px-4">
      <div
        className="rounded-[28px] border border-line bg-panel shadow-[0_4px_24px_rgba(11,87,208,0.10)] transition-colors focus-within:border-nv"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files) }}
      >
        <FileUpload items={files} onRemove={(id) => setFiles((f) => f.filter((x) => x.id !== id))} visionOk={visionOk} />
        <textarea
          ref={taRef} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} rows={1}
          placeholder={imageMode ? 'Describe the image you want to create…' : 'Ask Alpha…  (Enter to send, Shift+Enter for new line)'} aria-label="Message"
          className="block max-h-[200px] w-full resize-none bg-transparent px-5 py-3.5 text-[0.95rem] outline-none placeholder:text-mute"
        />
        <div className="flex items-center gap-1 px-3 pb-2.5">
          <input ref={fileRef} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          <input ref={imgRef} type="file" multiple accept=".png,.jpg,.jpeg" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          <button onClick={() => fileRef.current.click()} className="btn btn-ghost !rounded-full !p-2" aria-label="Attach file" title="Attach file (PDF, DOCX, TXT, CSV, XLSX, images)"><Paperclip size={18} /></button>
          <button onClick={() => imgRef.current.click()} className="btn btn-ghost !rounded-full !p-2" aria-label="Upload image" title="Upload image"><ImagePlus size={18} /></button>
          <button onClick={toggleMic} className={`btn btn-ghost !rounded-full !p-2 ${listening ? '!text-red-500' : ''}`} aria-label="Microphone" title={SR ? 'Dictate' : 'Not supported in this browser'}>
            <Mic size={18} className={listening ? 'animate-pulse' : ''} />
          </button>
          {canImage && (
            <button onClick={() => setImageMode((v) => !v)} aria-pressed={imageMode} title="Create image from text"
              className={`btn !rounded-full !px-3 !py-1.5 ${imageMode ? 'btn-primary' : 'btn-outline'}`}>
              <Palette size={16} /> <span className="hidden sm:inline">Create image</span>
            </button>
          )}
          {!imageMode && <div className="ml-1 min-w-0"><ModelSelector value={modelId} onChange={onModelChange} up /></div>}
          <div className="flex-1" />
          {busy ? (
            <button onClick={onStop} className="btn btn-primary !rounded-full !p-2" aria-label="Stop generating" title="Stop generating"><Square size={16} fill="currentColor" /></button>
          ) : (
            <button onClick={submit} disabled={!canSend} className="btn btn-primary !rounded-full !p-2" aria-label="Send message" title="Send"><ArrowUp size={18} /></button>
          )}
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-mute">Alpha can make mistakes. Verify important information.</p>
    </div>
  )
}
