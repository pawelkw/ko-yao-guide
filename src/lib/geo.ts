import { useEffect, useRef, useState } from 'preact/hooks'
import type { Lang, T } from './i18n.ts'

export type LatLon = { lat: number; lon: number }

export function km(a: LatLon, b: LatLon) {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

export const distance = (d: number, l: Lang) =>
  d < 1 ? `${Math.max(10, Math.round(d * 100) * 10)} m` : `${d.toLocaleString(l === 'pl' ? 'pl-PL' : 'en-GB', { maximumFractionDigits: d < 10 ? 1 : 0 })} km`

const WINDS: T[] = [['north', 'na północ'], ['north-east', 'na północny wschód'], ['east', 'na wschód'], ['south-east', 'na południowy wschód'], ['south', 'na południe'], ['south-west', 'na południowy zachód'], ['west', 'na zachód'], ['north-west', 'na północny zachód']]
/** Compass direction from a to b. */
export function heading(a: LatLon, b: LatLon): T {
  const x = (b.lon - a.lon) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180))
  const deg = (Math.atan2(x, b.lat - a.lat) * 180) / Math.PI
  return WINDS[Math.round((deg + 360) / 45) % 8]
}

export const directions = (p: LatLon) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`
export const lookup = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`

/** +6676597109 becomes +66 76 597 109. Short numbers stay as they are. */
export const phone = (n: string) => n.replace(/^(\+66)(2|\d{2})(\d{3})(\d{3,4})$/, '$1 $2 $3 $4')

export type Position = { state: 'idle' | 'waiting' | 'denied' | 'failed' } | ({ state: 'ok'; accuracy: number } & LatLon)

// Each view asks again when it opens. Starting from the last fix keeps lists from jumping in between.
let last: { pos: Position; at: number } | undefined
const recent = () => (last && Date.now() - last.at < 120_000 ? last.pos : undefined)

/** The position stays on the phone: it is only used for sorting and the map dot. */
export function usePosition(active: boolean): Position {
  const [pos, set] = useState<Position>((active && recent()) || { state: 'idle' })
  useEffect(() => {
    if (!active) return set({ state: 'idle' })
    if (!('geolocation' in navigator)) return set({ state: 'failed' })
    set(recent() ?? { state: 'waiting' })
    const id = navigator.geolocation.watchPosition(
      ({ coords: c }) => {
        last = { pos: { state: 'ok', lat: c.latitude, lon: c.longitude, accuracy: c.accuracy }, at: Date.now() }
        set(last.pos)
      },
      (e) => set((old) => (old.state === 'ok' && e.code !== e.PERMISSION_DENIED ? old : { state: e.code === e.PERMISSION_DENIED ? 'denied' : 'failed' })),
      { enableHighAccuracy: true, maximumAge: 15_000, timeout: 20_000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [active])
  return pos
}

/** Follows the position in steps of 100 m, so a sorted list does not reorder under the finger. */
export function useSteady(pos: LatLon | undefined): LatLon | undefined {
  const kept = useRef<LatLon | undefined>(undefined)
  if (!pos || !kept.current || km(kept.current, pos) > 0.1) kept.current = pos
  return kept.current
}
