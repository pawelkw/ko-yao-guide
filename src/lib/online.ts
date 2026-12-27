import { useEffect, useState } from 'preact/hooks'
import { AREAS, type AreaId } from '../data/places.ts'
import { load, save } from './store.ts'

type Cached<V> = { at: number; value: V }

/** Shows the last saved answer at once and refreshes it when there is a connection. */
function useCached<V>(key: string, maxAgeMs: number, fetcher: () => Promise<V>) {
  const [entry, set] = useState<Cached<V> | null>(() => load(key, null))
  useEffect(() => {
    let live = true
    const refresh = async () => {
      const last = load<Cached<V> | null>(key, null)
      if (!navigator.onLine || (last && Date.now() - last.at < maxAgeMs)) return
      try {
        const next = { at: Date.now(), value: await fetcher() }
        save(key, next)
        if (live) set(next)
      } catch {
        // Keep showing the previous answer. Its age is displayed next to it.
      }
    }
    void refresh()
    window.addEventListener('online', refresh)
    return () => { live = false; window.removeEventListener('online', refresh) }
  }, [key])
  return entry
}

export type DayWeather = { code: number; max: number; rain: number; wind: number; uv: number }
export type Weather = Record<string, Record<string, DayWeather>>

export const useWeather = () =>
  useCached<Weather>('weather', 2 * 3_600_000, async () => {
    const ids = Object.keys(AREAS) as AreaId[]
    const q = new URLSearchParams({
      latitude: ids.map((i) => AREAS[i].lat.toFixed(2)).join(','),
      longitude: ids.map((i) => AREAS[i].lon.toFixed(2)).join(','),
      daily: 'weather_code,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max,uv_index_max',
      timezone: 'Asia/Bangkok',
      forecast_days: '16',
    })
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`)
    if (!res.ok) throw new Error(String(res.status))
    const list = (await res.json()) as { daily: Record<string, (number | null)[]> & { time: string[] } }[]
    return Object.fromEntries(list.map(({ daily: d }, i) => [ids[i], Object.fromEntries(d.time.flatMap((day, k) =>
      d.weather_code[k] == null || d.temperature_2m_max[k] == null ? [] : [[day, {
        code: d.weather_code[k]!, max: Math.round(d.temperature_2m_max[k]!), rain: d.precipitation_probability_max[k] ?? 0,
        wind: Math.round(d.wind_speed_10m_max[k] ?? 0), uv: Math.round(d.uv_index_max[k] ?? 0),
      }]]))]))
  })

export type Rates = { date: string; PLN: number; EUR: number }
// ECB reference rate, used until the phone has fetched a newer one.
const SEED: Rates = { date: '2026-12-24', PLN: 0.12199, EUR: 0.027573 }

export function useRates(): Rates {
  const entry = useCached<Rates>('rates', 12 * 3_600_000, async () => {
    const res = await fetch('https://api.frankfurter.dev/v2/rates?base=THB&quotes=PLN,EUR')
    if (!res.ok) throw new Error(String(res.status))
    const rows = (await res.json()) as { date: string; quote: string; rate: number }[]
    const of = (q: string) => rows.find((r) => r.quote === q)
    const [pln, eur] = [of('PLN'), of('EUR')]
    if (!pln || !eur) throw new Error('incomplete')
    return { date: pln.date < eur.date ? pln.date : eur.date, PLN: pln.rate, EUR: eur.rate }
  })
  return entry?.value ?? SEED
}
