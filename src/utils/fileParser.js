// Browser-side extraction for uploaded files.
const MAX_CHARS = 60000

export const ACCEPT = '.pdf,.docx,.txt,.csv,.xlsx,.png,.jpg,.jpeg'
const IMAGE_EXT = ['png', 'jpg', 'jpeg']
const ext = (n) => n.split('.').pop().toLowerCase()
export const isImage = (name) => IMAGE_EXT.includes(ext(name))

function readAsDataURL(file) {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result)
    r.onerror = () => rej(new Error('Could not read file'))
    r.readAsDataURL(file)
  })
}

// Downscale to keep localStorage and request sizes sane.
async function downscale(dataUrl, max = 1024) {
  const img = await new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = () => rej(new Error('Invalid image'))
    i.src = dataUrl
  })
  const s = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.8)
}

async function parsePdf(file) {
  const pdfjs = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  let out = ''
  for (let i = 1; i <= pdf.numPages && out.length < MAX_CHARS; i++) {
    const page = await pdf.getPage(i)
    const tc = await page.getTextContent()
    out += `\n[Page ${i}]\n` + tc.items.map((t) => t.str).join(' ')
  }
  return out.trim()
}

async function parseDocx(file) {
  const mammoth = await import('mammoth/mammoth.browser')
  const r = await (mammoth.default || mammoth).extractRawText({ arrayBuffer: await file.arrayBuffer() })
  return r.value
}

async function parseXlsx(file) {
  const XLSX = await import('xlsx')
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  return wb.SheetNames.map((n) => `[Sheet: ${n}]\n${XLSX.utils.sheet_to_csv(wb.Sheets[n])}`).join('\n\n')
}

/** Returns { kind: 'text'|'image', text?, preview?, truncated? } or throws. */
export async function parseFile(file) {
  const e = ext(file.name)
  if (file.size > 25 * 1024 * 1024) throw new Error('File is larger than 25 MB')
  if (IMAGE_EXT.includes(e)) {
    const preview = await downscale(await readAsDataURL(file))
    return { kind: 'image', preview }
  }
  let text
  if (e === 'pdf') text = await parsePdf(file)
  else if (e === 'docx') text = await parseDocx(file)
  else if (e === 'xlsx') text = await parseXlsx(file)
  else if (e === 'txt' || e === 'csv') text = await file.text()
  else throw new Error(`Unsupported file type: .${e}`)
  if (!text || !text.trim()) throw new Error('No readable text found (scanned/empty file?)')
  const truncated = text.length > MAX_CHARS
  return { kind: 'text', text: truncated ? text.slice(0, MAX_CHARS) : text, truncated }
}
