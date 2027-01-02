import type { Lang } from './i18n.ts'

export const TH = 'Asia/Bangkok'
const DAY = 86_400_000

// ?now=<ISO time> previews the app at another moment.
const forced = Date.parse((new URLSearchParams(location.search).get('now') ?? '').replace(' ', '+'))
const shift = Number.isNaN(forced) ? 0 : forced - Date.now()
export const now = () => Date.now() + shift

const locale = (l: Lang) => (l === 'pl' ? 'pl-PL' : 'en-GB')
export const isoDay = (ms: number, timeZone = TH) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(ms)
export const dayStart = (iso: string) => Date.parse(`${iso}T00:00:00+07:00`)
export const addDays = (iso: string, n: number) => isoDay(dayStart(iso) + n * DAY)
export const daysBetween = (a: string, b: string) => Math.round((dayStart(b) - dayStart(a)) / DAY)
export const clock = (ms: number, timeZone = TH) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(ms)
export const longDay = (iso: string, l: Lang) =>
  new Intl.DateTimeFormat(locale(l), { timeZone: TH, weekday: 'long', day: 'numeric', month: 'long' }).format(dayStart(iso))
export const shortDay = (iso: string, l: Lang) =>
  new Intl.DateTimeFormat(locale(l), { timeZone: TH, day: 'numeric', month: 'short' }).format(dayStart(iso))
export const fullDay = (iso: string, l: Lang) =>
  new Intl.DateTimeFormat(locale(l), { timeZone: TH, day: 'numeric', month: 'long', year: 'numeric' }).format(dayStart(iso))
export const weekday = (iso: string, l: Lang) =>
  new Intl.DateTimeFormat(locale(l), { timeZone: TH, weekday: 'short' }).format(dayStart(iso))

export function plural(n: number, l: Lang, en: [string, string], pl: [string, string, string]) {
  if (l === 'en') return `${n} ${en[n === 1 ? 0 : 1]}`
  const few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
  return `${n} ${pl[n === 1 ? 0 : few ? 1 : 2]}`
}
