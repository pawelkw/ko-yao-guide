import { useEffect, useState } from 'preact/hooks'
import { readLine, type Reading } from './match.ts'
import type { Pixels } from './ocr.ts'
import type { Box, Reply, Request } from './ocr.worker.ts'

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

const make = () => new Worker(new URL('./ocr.worker.ts', import.meta.url), { type: 'module' })
const ask = (w: Worker, m: Request, transfer: Transferable[] = []) => new Promise<Reply>((ok, no) => {
  w.onmessage = ({ data }: MessageEvent<Reply>) => data.type === 'error' ? no(new Error(data.message)) : ok(data)
  w.onerror = (e) => no(new Error(e.message || 'worker failed'))
  w.postMessage(m, transfer)
})

/** Each reader holds its own copy of the model. A third is only slightly faster but takes 100 MB more, which iPhones may refuse. */
const READERS = (navigator.hardwareConcurrency || 2) > 2 ? 2 : 1
let workers: Worker[] = []
const stop = () => { workers.forEach((w) => w.terminate()); workers = [] }
/** The models take a lot of memory, so they only stay loaded while another photo is likely. */
const IDLE = 60_000
let idle: ReturnType<typeof setTimeout> | undefined
let id = 0
let busy = false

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
  // A scan still running is for an older photo. Its workers cannot be interrupted, only replaced.
  clearTimeout(idle)
  if (busy) stop()
  while (workers.length < READERS) workers.push(make())
  const crew = workers, base = new URL('./', document.baseURI).href
  busy = true
  try {
    const [first, ...rest] = crew
    const warm = rest.map((w) => ask(w, { type: 'read', base }))
    warm.forEach((w) => w.catch(() => {}))
    const found = await ask(first, { type: 'find', base, small, full }, [small.data.buffer, full.data.buffer])
    if (mine !== id || found.type !== 'found') return
    put({ ...scan!, total: found.lines.length })
    const queue = [...found.lines]
    const read = async (w: Worker, ready?: Promise<unknown>) => {
      await ready
      for (let line = queue.shift(); line && mine === id; line = queue.shift()) {
        const got = await ask(w, { type: 'read', base, crop: line.crop }, [line.crop.out.buffer])
        if (mine !== id || got.type !== 'text' || !scan) return
        put({ ...scan, read: scan.read + 1, lines: got.text ? [...scan.lines, { ...readLine(got.text, got.slices), text: got.text, box: line.box }].sort((a, b) => a.box.y - b.box.y) : scan.lines })
      }
    }
    await Promise.all(crew.map((w, i) => read(w, warm[i - 1])))
    if (mine === id && scan) put({ ...scan, state: 'done' })
  } catch (e) {
    if (mine !== id) return
    console.warn('Menu scanner:', e)
    stop()
    if (scan) put({ ...scan, state: 'failed' })
  } finally {
    if (mine === id) { busy = false; idle = setTimeout(stop, IDLE) }
  }
}

export function clearScan() {
  id++
  if (busy) { stop(); busy = false }
  if (scan) URL.revokeObjectURL(scan.photo)
  put(undefined)
}

export function useScan() {
  const [s, set] = useState(scan)
  useEffect(() => { listeners.add(set); set(scan); return () => { listeners.delete(set) } }, [])
  return s
}
