import { useEffect, useRef, useState } from 'preact/hooks'
import type { Map as LibreMap, Marker } from 'maplibre-gl'
import { useLang } from '../lib/i18n.ts'
import type { LatLon, Position } from '../lib/geo.ts'

const LIMITS: [[number, number], [number, number]] = [[98.2, 7.83], [98.73, 8.27]]
const covered = (x: LatLon) => x.lon > LIMITS[0][0] && x.lon < LIMITS[1][0] && x.lat > LIMITS[0][1] && x.lat < LIMITS[1][1]

export type Pin = LatLon & { id: string; label: string; tone?: string }

let engine: Promise<typeof import('maplibre-gl')> | undefined

async function boot() {
  const [lib, { default: workerUrl }, { PMTiles, Protocol }] = await Promise.all([
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    import('pmtiles'),
    import('maplibre-gl/dist/maplibre-gl.css'),
  ])
  const res = await fetch('./map/area.pmtiles')
  if (!res.ok) throw new Error(`map ${res.status}`)
  // Held in memory because Safari cannot serve byte ranges from the offline cache.
  const file = await res.arrayBuffer()
  const protocol = new Protocol()
  protocol.add(new PMTiles({ getKey: () => 'area', getBytes: async (offset, length) => ({ data: file.slice(offset, offset + length) }) }))
  lib.setWorkerUrl(workerUrl)
  lib.addProtocol('pmtiles', protocol.tile)
  return lib
}

export function MapView({ pins, me, selected, onSelect, focus }: { pins: Pin[]; me?: Position; selected?: string; onSelect: (id: string) => void; focus: LatLon }) {
  const { lang, t } = useLang()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<LibreMap | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const select = useRef(onSelect)
  select.current = onSelect

  useEffect(() => {
    let gone = false
    const start = async () => {
      engine ??= boot()
      const [lib, { layers, namedFlavor }] = await Promise.all([engine, import('@protomaps/basemaps')])
      if (gone || !box.current) return
      const dark = matchMedia('(prefers-color-scheme: dark)').matches
      const base = new URL('./map/', location.href.split('#')[0]).href
      const flavor = { ...namedFlavor(dark ? 'dark' : 'light'), ...(dark ? {} : { water: '#8fd0cd', earth: '#f3f5ea', background: '#8fd0cd' }) }
      const m = new lib.Map({
        container: box.current,
        center: [focus.lon, focus.lat],
        zoom: 12.5,
        minZoom: 9,
        maxZoom: 18,
        maxBounds: LIMITS,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        style: {
          version: 8,
          glyphs: `${base}fonts/{fontstack}/{range}.pbf`,
          sprite: `${base}sprites/${dark ? 'dark' : 'light'}`,
          sources: { protomaps: { type: 'vector', url: 'pmtiles://area', attribution: '<a href="https://protomaps.com">Protomaps</a> © <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>' } },
          layers: layers('protomaps', flavor, { lang }),
        },
      })
      m.touchZoomRotate.disableRotation()
      map.current = m
      m.once('load', () => !gone && setReady(true))
    }
    start().catch(() => { engine = undefined; if (!gone) setFailed(true) })
    return () => { gone = true; map.current?.remove(); map.current = null; setReady(false) }
  }, [lang])

  const spot = me?.state === 'ok' && covered(me) ? me : null
  const located = spot !== null
  // Sorted, because a new order alone must not move a map someone is looking at.
  const key = pins.map((x) => x.id).sort().join('|')
  useEffect(() => {
    const m = map.current
    if (!ready || !m) return
    let made: Marker[] = []
    let live = true
    void engine!.then((lib) => {
      if (!live) return
      made = pins.map((x) => {
        const el = document.createElement('button')
        el.type = 'button'
        el.className = `pin ${x.tone ?? ''}`
        el.dataset.id = x.id
        el.setAttribute('aria-label', x.label)
        el.addEventListener('click', (e) => { e.stopPropagation(); select.current(x.id) })
        return new lib.Marker({ element: el, anchor: 'bottom' }).setLngLat([x.lon, x.lat]).addTo(m)
      })
      if (pins.length > 1 || (spot && pins.length)) {
        const b = new lib.LngLatBounds()
        pins.slice(0, 12).forEach((x) => b.extend([x.lon, x.lat]))
        if (spot) b.extend([spot.lon, spot.lat])
        m.fitBounds(b, { padding: 48, maxZoom: 14.5, duration: 0 })
      } else m.jumpTo({ center: [pins[0]?.lon ?? focus.lon, pins[0]?.lat ?? focus.lat], zoom: 13 })
    })
    return () => { live = false; made.forEach((x) => x.remove()) }
  }, [ready, key, located])

  useEffect(() => {
    box.current?.querySelectorAll<HTMLElement>('.pin').forEach((el) => el.classList.toggle('on', el.dataset.id === selected))
    const hit = pins.find((x) => x.id === selected)
    if (hit) map.current?.easeTo({ center: [hit.lon, hit.lat], duration: 300 })
  }, [selected, ready, key, located])

  useEffect(() => {
    const m = map.current
    if (!ready || !m || !spot) return
    let dot: Marker | undefined
    let live = true
    void engine!.then((lib) => {
      if (!live) return
      const el = document.createElement('div')
      el.className = 'me'
      el.setAttribute('role', 'img')
      el.setAttribute('aria-label', t('You are here', 'Tu jesteś'))
      dot = new lib.Marker({ element: el }).setLngLat([spot.lon, spot.lat]).addTo(m)
    })
    return () => { live = false; dot?.remove() }
  }, [ready, spot?.lat, spot?.lon])

  return (
    <div class="map" role="region" aria-label={t('Map', 'Mapa')}>
      <div ref={box} class="map-box" />
      {!ready && <p class="map-note">{failed ? t('The map could not load. Use the list below.', 'Nie udało się wczytać mapy. Skorzystajcie z listy poniżej.') : t('Loading map', 'Wczytywanie mapy')}</p>}
    </div>
  )
}
