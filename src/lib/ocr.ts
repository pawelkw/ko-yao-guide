// Finds and reads text lines in a photo, with PaddleOCR detection and Thai recognition models on ONNX Runtime.
import * as ort from 'onnxruntime-web/wasm'

export type Pixels = { data: Uint8ClampedArray; w: number; h: number }

// Normalisation the detection model was trained with (ImageNet statistics, blue-green-red order).
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225]
const INK = 0.3, MIN_SCORE = 0.45, MIN_PIXELS = 40, GROW = 1.2, LINE = 48, MAX_LINE = 1600, UNLIKELY = 0.002

export type Area = { mx: number; my: number; angle: number; u: number; v: number; w: number; h: number }

export async function findLines(det: ort.InferenceSession, { data, w, h }: Pixels): Promise<Area[]> {
  const size = w * h, input = new Float32Array(3 * size)
  for (let i = 0; i < size; i++) for (let c = 0; c < 3; c++) input[c * size + i] = (data[i * 4 + 2 - c] / 255 - MEAN[c]) / STD[c]
  const map = (await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, h, w]) }))[det.outputNames[0]].data as Float32Array
  const seen = new Uint8Array(size), areas: Area[] = []
  for (let i = 0; i < size; i++) {
    if (seen[i] || map[i] <= INK) continue
    const stack = [i], px: number[] = []
    seen[i] = 1
    let sum = 0, mx = 0, my = 0
    while (stack.length) {
      const k = stack.pop()!, x = k % w, y = (k / w) | 0
      px.push(k); sum += map[k]; mx += x; my += y
      const visit = (q: number) => { if (!seen[q] && map[q] > INK) { seen[q] = 1; stack.push(q) } }
      if (x + 1 < w) visit(k + 1)
      if (x > 0) visit(k - 1)
      if (y + 1 < h) visit(k + w)
      if (y > 0) visit(k - w)
    }
    if (px.length < MIN_PIXELS || sum / px.length < MIN_SCORE) continue
    mx /= px.length; my /= px.length
    let xx = 0, yy = 0, xy = 0
    for (const k of px) { const a = (k % w) - mx, b = ((k / w) | 0) - my; xx += a * a; yy += b * b; xy += a * b }
    let angle = 0.5 * Math.atan2(2 * xy, xx - yy)
    // Steeper than this is a blob or vertical decoration, not a tilted photo.
    if (Math.abs(angle) > 1) angle = 0
    const cos = Math.cos(angle), sin = Math.sin(angle)
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
    for (const k of px) {
      const a = (k % w) - mx, b = ((k / w) | 0) - my, u = a * cos + b * sin, v = b * cos - a * sin
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v)
    }
    const bw = u1 - u0 + 1, bh = v1 - v0 + 1
    if (bh < 4) continue
    // The model marks a shrunken core of each line, so the box grows back to full letter height.
    const pad = (bw * bh * GROW) / (2 * (bw + bh))
    areas.push({ mx, my, angle, u: u0 - pad, v: v0 - pad, w: bw + 2 * pad, h: bh + 2 * pad })
  }
  return areas
}

/** One line, levelled and ready for the recogniser. */
export type Crop = { out: Float32Array<ArrayBuffer>; width: number }

/** Cuts one line out of the photo, levelled and scaled to the height the recogniser expects. */
export function cut({ data, w, h }: Pixels, a: Area, scale: number): Crop {
  const k = LINE / a.h, width = Math.max(16, Math.min(MAX_LINE, Math.round(a.w * k))), step = a.h / LINE, stepX = a.w / width
  const out = new Float32Array(3 * width * LINE), cos = Math.cos(a.angle), sin = Math.sin(a.angle)
  // Several samples per output pixel when shrinking, otherwise thin strokes vanish.
  const n = Math.min(3, Math.max(1, Math.round(step * scale)))
  for (let y = 0; y < LINE; y++) for (let x = 0; x < width; x++) {
    let b = 0, g = 0, r = 0
    for (let sy = 0; sy < n; sy++) for (let sx = 0; sx < n; sx++) {
      const u = a.u + (x + (sx + 0.5) / n) * stepX, v = a.v + (y + (sy + 0.5) / n) * step
      const px = Math.min(w - 1.001, Math.max(0, (a.mx + u * cos - v * sin + 0.5) * scale - 0.5)), py = Math.min(h - 1.001, Math.max(0, (a.my + u * sin + v * cos + 0.5) * scale - 0.5))
      const ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy, i = (iy * w + ix) * 4, j = i + w * 4
      const mix = (c: number) => (data[i + c] * (1 - fx) + data[i + 4 + c] * fx) * (1 - fy) + (data[j + c] * (1 - fx) + data[j + 4 + c] * fx) * fy
      r += mix(0); g += mix(1); b += mix(2)
    }
    const at = y * width + x, d = n * n * 127.5
    out[at] = b / d - 1; out[at + width * LINE] = g / d - 1; out[at + 2 * width * LINE] = r / d - 1
  }
  return { out, width }
}

/** What one narrow slice of a line may show: each likely character with its probability. Blank slices list nothing. */
export type Slice = [char: string, p: number][]

export async function readLetters(rec: ort.InferenceSession, chars: string[], { out, width }: Crop) {
  const res = (await rec.run({ [rec.inputNames[0]]: new ort.Tensor('float32', out, [1, 3, LINE, width]) }))[rec.outputNames[0]]
  const p = res.data as Float32Array, [, steps, classes] = res.dims
  const slices: Slice[] = []
  let text = '', prev = 0
  for (let i = 0; i < steps; i++) {
    let best = 0
    const slice: Slice = []
    for (let c = 0; c < classes; c++) {
      const q = p[i * classes + c]
      if (q > p[i * classes + best]) best = c
      if (c && q > UNLIKELY) slice.push([chars[c] ?? '', q])
    }
    slices.push(slice)
    // CTC output: class 0 separates letters, and repeats are one letter.
    if (best && best !== prev) text += chars[best] ?? ''
    prev = best
  }
  return { text: text.trim(), slices }
}
