import { useEffect, useState } from 'preact/hooks'
import { load, save } from './store.ts'
import { extremes } from './tide.ts'
import { dayStart } from './time.ts'
import { changes, keyOf, merge, split, type Cell, type Doc } from './sync.ts'

/** Day to place names, in visiting order. */
export type Plan = Record<string, string[]>
// The real clock, not now(): previewing another date must not make a change look newer than it is.
const seconds = () => Math.floor(Date.now() / 1000)

function adopt(): Doc {
  const at = seconds()
  const doc: Doc = {}
  Object.entries(load<Plan>('plan', {})).forEach(([day, names]) => names.forEach((n, pos) => { doc[keyOf(day, n)] = { on: true, pos, at } }))
  load<string[]>('saved', []).forEach((n) => { doc[keyOf('', n)] = { on: true, pos: 0, at } })
  return doc
}

let doc = load<Doc | null>('shared', null) ?? adopt()
let plan: Plan = {}
let stars: string[] = []
const watchers = new Set<() => void>()

function derive() {
  plan = {}
  stars = []
  const live = Object.entries(doc).filter(([, c]) => c.on).sort(([a, x], [b, y]) => x.pos - y.pos || (a < b ? -1 : 1))
  for (const [k] of live) {
    const { day, name } = split(k)
    if (day) (plan[day] ??= []).push(name)
    else stars.push(name)
  }
}
derive()

function put(next: Doc) {
  doc = next
  save('shared', doc)
  derive()
  watchers.forEach((w) => w())
}
/** Always later than the entry it replaces, even if the other phone's clock runs ahead. */
const stamp = (key: string, c: Omit<Cell, 'at'>): Doc => ({ [key]: { ...c, at: Math.max(seconds(), (doc[key]?.at ?? 0) + 1) } })

function useDoc() {
  const [, set] = useState(0)
  useEffect(() => {
    const w = () => set((n) => n + 1)
    watchers.add(w)
    return () => { watchers.delete(w) }
  }, [])
}
export const usePlan = () => { useDoc(); return plan }
export const useStars = () => { useDoc(); return stars }
export const useShared = () => { useDoc(); return doc }

const on = (day: string) => plan[day] ?? []
export function add(day: string, name: string) {
  if (on(day).includes(name)) return
  const last = on(day).at(-1)
  put({ ...doc, ...stamp(keyOf(day, name), { on: true, pos: last ? Math.min(255, doc[keyOf(day, last)].pos + 1) : 0 }) })
}
export function remove(day: string, name: string) {
  const key = keyOf(day, name)
  if (doc[key]?.on) put({ ...doc, ...stamp(key, { on: false, pos: 0 }) })
}
export const move = (from: string, to: string, name: string) => { add(to, name); remove(from, name) }
export function shift(day: string, name: string, by: 1 | -1) {
  const list = [...on(day)]
  const i = list.indexOf(name)
  const j = i + by
  if (i < 0 || j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  const next = { ...doc }
  list.forEach((n, pos) => { const key = keyOf(day, n); if (doc[key].pos !== pos) Object.assign(next, stamp(key, { on: true, pos })) })
  put(next)
}
export const toggleStar = (name: string) => put({ ...doc, ...stamp(keyOf('', name), { on: !stars.includes(name), pos: 0 }) })
export const daysWith = (p: Plan, name: string) => Object.keys(p).filter((d) => p[d].includes(name)).sort()

export function absorb(other: Doc) {
  const next = merge(doc, other)
  const diff = changes(doc, next)
  put(next)
  return diff
}

/** High and low water while it is light enough to use it. */
export const daylightTides = (iso: string) => extremes(dayStart(iso) + 6 * 3_600_000, dayStart(iso) + 18.7 * 3_600_000)
