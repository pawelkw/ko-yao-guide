import { useEffect, useState } from 'preact/hooks'
import { readLine, type Reading } from './match.ts'
import type { Box, Pixels, Reply, Request } from './ocr.worker.ts'

export type Line = Reading & { text: string; box: Box }
export type Scan = { photo: string; ratio: number; lines: Line[]; total?: number; read: number; state: 'reading' | 'done' | 'failed' }

// Kept outside the view, so opening another screen does not lose the result. Never written to storage.
let scan: Scan | undefined
const listeners = new Set<(s: Scan | undefined) => void>()
const put = (s: Scan | undefined) => { scan = s; listeners.forEach((l) => l(s)) }

/** Longest side used to find lines. Bigger finds smaller print but takes longer. */
const FIND = 1280
/** iPhones refuse canvases much larger than this. */
const READ = 3000

const pixels = (img: ImageBitmap | HTMLImageElement, w: number, h: number): Pixels => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, 0, 0, w, h)
  const { data } = g.getImageData(0, 0, w, h)
  // Frees the memory at once on iPhones, which otherwise run out after a few photos.
  c.width = c.height = 0
  return { data, w, h }
}

let worker: Worker | undefined
let id = 0

export async function startScan(file: File) {
  const mine = ++id
  if (scan) URL.revokeObjectURL(scan.photo)
  const photo = URL.createObjectURL(file)
  const img = new Image()
  img.src = photo
  try { await img.decode() } catch { put({ photo, ratio: 1, lines: [], read: 0, state: 'failed' }); return }
  if (mine !== id) return
  const W = img.naturalWidth, H = img.naturalHeight, long = Math.max(W, H)
  put({ photo, ratio: W / H, lines: [], read: 0, state: 'reading' })
  // Lets the photo appear before the heavy work starts.
  await new Promise((r) => setTimeout(r, 50))
  const s = Math.min(FIND / long, 2), by32 = (n: number) => Math.max(32, Math.round((n * s) / 32) * 32)
  const small = pixels(img, by32(W), by32(H))
  const f = Math.min(READ / long, 1), full = pixels(img, Math.round(W * f), Math.round(H * f))
  const fail = () => { if (mine === id && scan) put({ ...scan, state: 'failed' }); worker?.terminate(); worker = undefined }
  if (!worker) worker = new Worker(new URL('./ocr.worker.ts', import.meta.url), { type: 'module' })
  worker.onerror = fail
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if (data.id !== id || !scan) return
    if (data.type === 'found') put({ ...scan, total: data.count })
    if (data.type === 'line') put({ ...scan, read: scan.read + 1, lines: data.text ? [...scan.lines, { ...readLine(data.text), text: data.text, box: data.box }] : scan.lines })
    if (data.type === 'done') put({ ...scan, state: 'done' })
    if (data.type === 'error') { console.warn('Menu scanner:', data.message); fail() }
  }
  const msg: Request = { id: mine, base: new URL('./', document.baseURI).href, small, full }
  worker.postMessage(msg, [small.data.buffer, full.data.buffer])
}

export function clearScan() {
  id++
  if (scan) URL.revokeObjectURL(scan.photo)
  put(undefined)
}

export function useScan() {
  const [s, set] = useState(scan)
  useEffect(() => { listeners.add(set); set(scan); return () => { listeners.delete(set) } }, [])
  return s
}
