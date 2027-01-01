// Runs the menu reader off the main thread. Several of these work at once: one finds the lines, all of them read.
import * as ort from 'onnxruntime-web/wasm'
import { cut, findLines, readLetters, type Crop, type Pixels, type Slice } from './ocr.ts'

/** Centre, size and angle, all relative to the photo's width and height except `angle`. */
export type Box = { x: number; y: number; w: number; h: number; angle: number }
export type Request = { base: string } & (
  | { type: 'find'; /** Sized for finding lines; both sides divisible by 32. */ small: Pixels; /** Sized for reading them. */ full: Pixels }
  | { type: 'read'; crop?: Crop })
export type Reply =
  | { type: 'found'; lines: { box: Box; crop: Crop }[] }
  | { type: 'text'; text: string; slices: Slice[] }
  | { type: 'ready' }
  | { type: 'error'; message: string }

// Threads need cross-origin isolation headers, which GitHub Pages cannot send.
ort.env.wasm.numThreads = 1

const get = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return res
}
const model = async (url: string) => ort.InferenceSession.create(new Uint8Array(await (await get(url)).arrayBuffer()), { logSeverityLevel: 3 })

let finder: ReturnType<typeof model> | undefined
let reader: Promise<[ort.InferenceSession, string[]]> | undefined

async function answer(m: Request): Promise<Reply> {
  if (m.type === 'find') {
    const { small, full } = m
    const areas = (await findLines(await (finder ??= model(`${m.base}ocr/det.onnx`)), small)).sort((a, b) => a.my - b.my)
    return { type: 'found', lines: areas.map((a) => {
      const u = a.u + a.w / 2, v = a.v + a.h / 2, cos = Math.cos(a.angle), sin = Math.sin(a.angle)
      return { crop: cut(full, a, full.w / small.w), box: { x: (a.mx + u * cos - v * sin) / small.w, y: (a.my + u * sin + v * cos) / small.h, w: a.w / small.w, h: a.h / small.h, angle: a.angle } }
    }) }
  }
  const [rec, chars] = await (reader ??= Promise.all([model(`${m.base}ocr/rec.onnx`), get(`${m.base}ocr/dict.json`).then((r) => r.json() as Promise<string[]>)]))
  return m.crop ? { type: 'text', ...(await readLetters(rec, chars, m.crop)) } : { type: 'ready' }
}

onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    const reply = await answer(data)
    postMessage(reply, { transfer: reply.type === 'found' ? reply.lines.map((l) => l.crop.out.buffer) : [] })
  } catch (e) {
    postMessage({ type: 'error', message: String(e) } satisfies Reply)
  }
}
