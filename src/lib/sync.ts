import { PLACES } from '../data/places.ts'

/**
 * Plan tiles and stars, shared between phones without a server. Each one remembers when it last
 * changed, and removed ones stay as "off", so two copies can be merged in any order.
 */
export type Cell = { on: boolean; pos: number; /** Seconds since 1970. */ at: number }
/** Key: `<day>|<place>` for a tile, `|<place>` for a star. */
export type Doc = Record<string, Cell>

const PREFIX = 'YAO1'
const STAR = 31
const EPOCH = 1_767_225_600 // 1 January 2026, keeps times short in the code.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export const keyOf = (day: string, name: string) => `${day}|${name}`
export const split = (key: string) => { const i = key.indexOf('|'); return { day: key.slice(0, i), name: key.slice(i + 1) } }

function hash(data: ArrayLike<number>) {
  let h = 0x811c9dc5
  for (let i = 0; i < data.length; i++) h = Math.imul(h ^ data[i], 0x01000193) >>> 0
  return (h ^ (h >>> 16)) & 0xffff
}
/** Taken from the name and not from the position in the list, so phones on different app versions still agree. */
export const placeId = (name: string) => hash(new TextEncoder().encode(name))
let from: typeof PLACES | undefined
let ids = new Map<number, string>()
function byId() {
  if (from !== PLACES) { from = PLACES; ids = new Map(PLACES.map((x) => [placeId(x.name), x.name])) }
  return ids
}

// Equal times need a fixed rule, otherwise the two phones could settle on different results.
const newer = (a: Cell, b: Cell) => (a.at !== b.at ? a.at > b.at : a.on !== b.on ? a.on : a.pos >= b.pos)
export function merge(a: Doc, b: Doc): Doc {
  const out = { ...a }
  for (const k in b) if (!out[k] || !newer(out[k], b[k])) out[k] = b[k]
  return out
}

export const same = (a: Doc, b: Doc) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every((k) => a[k] && b[k] && a[k].on === b[k].on && a[k].pos === b[k].pos && a[k].at === b[k].at)
}

export function changes(before: Doc, after: Doc) {
  let added = 0
  let removed = 0
  for (const k in after) {
    const was = before[k]?.on ?? false
    if (after[k].on && !was) added++
    if (!after[k].on && was) removed++
  }
  return { added, removed }
}

/** Only entries both phones can name: days of this trip and places in this app version. */
export const portable = (doc: Doc, days: string[]): Doc =>
  Object.fromEntries(Object.entries(doc).filter(([k]) => { const { day, name } = split(k); return (day === '' || days.includes(day)) && byId().has(placeId(name)) }))

/** Days travel as numbers, so a code sent in a chat does not reveal the dates. */
export function encode(doc: Doc, days: string[]): string {
  const out: number[] = []
  let last = EPOCH
  const list = Object.entries(portable(doc, days)).sort(([a, x], [b, y]) => x.at - y.at || (a < b ? -1 : 1))
  for (const [k, c] of list) {
    const { day, name } = split(k)
    const id = placeId(name)
    out.push(id >> 8, id & 255, ((day ? days.indexOf(day) : STAR) << 1) | Number(c.on), c.pos)
    let gap = c.at - last
    last = c.at
    while (gap > 127) { out.push((gap % 128) | 128); gap = Math.floor(gap / 128) }
    out.push(gap)
  }
  const sum = hash(out)
  out.push(sum >> 8, sum & 255)
  let text = PREFIX
  let bits = 0
  let held = 0
  for (const b of out) {
    held = (held << 8) | b
    bits += 8
    while (bits >= 5) { bits -= 5; text += ABC[(held >> bits) & 31] }
    held &= (1 << bits) - 1
  }
  return bits ? text + ABC[(held << (5 - bits)) & 31] : text
}

/** `null` when the text is not a complete code. `skipped` counts entries this phone does not know. */
export function decode(text: string, days: string[]): { doc: Doc; skipped: number } | null {
  const m = text.toUpperCase().replace(/\s+/g, '').match(/YAO1([A-Z2-7]+)/)
  if (!m) return null
  const data: number[] = []
  let bits = 0
  let held = 0
  for (const ch of m[1]) {
    held = (held << 5) | ABC.indexOf(ch)
    bits += 5
    if (bits >= 8) { bits -= 8; data.push((held >> bits) & 255) }
    held &= (1 << bits) - 1
  }
  const [hi, lo] = data.splice(-2)
  if (hash(data) !== ((hi << 8) | lo)) return null
  const doc: Doc = {}
  let skipped = 0
  let at = EPOCH
  for (let i = 0; i < data.length;) {
    const name = byId().get((data[i] << 8) | data[i + 1])
    const slot = data[i + 2] >> 1
    const on = (data[i + 2] & 1) === 1
    const pos = data[i + 3]
    i += 4
    let unit = 1
    while (data[i] > 127) { at += (data[i++] & 127) * unit; unit *= 128 }
    at += data[i++] * unit
    if (Number.isNaN(at)) return null
    const day = slot === STAR ? '' : days[slot]
    if (name === undefined || day === undefined) skipped++
    else doc[keyOf(day, name)] = { on, pos, at }
  }
  return { doc, skipped }
}
