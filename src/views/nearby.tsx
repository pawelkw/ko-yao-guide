import { useEffect, useMemo, useState } from 'preact/hooks'
import { useLang, type T } from '../lib/i18n.ts'
import type { Trip } from '../lib/trip.ts'
import { AREAS, type AreaId } from '../data/places.ts'
import { Chips } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'
import { MapView } from '../ui/map.tsx'
import { directions, distance, km, usePosition, type LatLon } from '../lib/geo.ts'
import { useStored } from '../lib/store.ts'
import { isoDay, now, shortDay } from '../lib/time.ts'

export const KINDS: Record<string, { name: T; query: string }> = {
  seven: { name: ['7-Eleven', '7-Eleven'], query: '7-Eleven' },
  atm: { name: ['ATM', 'Bankomat'], query: 'ATM' },
  pharmacy: { name: ['Pharmacy', 'Apteka'], query: 'pharmacy' },
  scooter: { name: ['Scooter rental', 'Skutery'], query: 'scooter rental' },
  laundry: { name: ['Laundry', 'Pralnia'], query: 'laundry' },
  grocery: { name: ['Shops', 'Sklepy'], query: 'minimart' },
  fuel: { name: ['Fuel', 'Paliwo'], query: 'gas station' },
}
type Row = LatLon & { id: string; name: string; hours: string; d: number }

export function Nearby({ kind, trip }: { kind: string; trip: Trip | null }) {
  const { t, p, lang } = useLang()
  const [gps, setGps] = useStored('gps', false)
  const [base, setBase] = useStored<AreaId>('area', 'noi')
  const [data, setData] = useState<{ updated: string; items: [string, number, number, string, string][] }>()
  const [selected, select] = useState<string>()
  const me = usePosition(gps)
  useEffect(() => { void import('../data/pois.json').then((m) => setData(m.default as unknown as typeof data)) }, [])
  useEffect(() => select(undefined), [kind])

  const stay = trip?.stays.find((s) => isoDay(now()) >= s.from && isoDay(now()) < s.to)
  const from: LatLon = me.state === 'ok' ? me : stay ?? AREAS[base]
  const rows = useMemo<Row[]>(() => (data?.items ?? [])
    .filter((x) => x[0] === kind)
    .map(([, lat, lon, name, hours]) => ({ lat, lon, name: name || p(KINDS[kind].name), hours, id: `${lat},${lon}`, d: km(from, { lat, lon }) }))
    .sort((a, b) => a.d - b.d).slice(0, 25), [data, kind, from.lat, from.lon, lang])
  const far = rows[0]?.d > 60

  return (
    <>
      <h1 class="page-title">{t('Nearby', 'W pobliżu')}</h1>
      <div class="bar">
        <Chips label={t('What to find', 'Czego szukasz')} value={kind} onPick={(k) => { location.hash = `#/nearby/${k}` }} options={Object.entries(KINDS).map(([id, k]) => ({ id, name: p(k.name) }))} />
      </div>
      <div class="from">
        <button class={`btn ${gps ? '' : 'main'}`} type="button" onClick={() => setGps(!gps)}><Icon name="nearby" size={18} />{gps ? t('Stop using my location', 'Wyłącz lokalizację') : t('Use my location', 'Użyj mojej lokalizacji')}</button>
        {me.state !== 'ok' && !stay && (
          <label>{t('Measure from', 'Licz od')} <select value={base} onChange={(e) => setBase(e.currentTarget.value as AreaId)}>{(Object.keys(AREAS) as AreaId[]).map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}</select></label>
        )}
      </div>
      <p class="lead" role="status">
        {me.state === 'waiting' && t('Finding your position.', 'Ustalanie położenia.')}
        {me.state === 'denied' && t('Location is blocked for this app. Allow it in the phone settings, or measure from an area.', 'Lokalizacja jest zablokowana dla tej aplikacji. Włącz ją w ustawieniach telefonu albo licz od wybranego miejsca.')}
        {me.state === 'failed' && t('No position yet. Go outside or measure from an area.', 'Brak pozycji. Wyjdź na zewnątrz albo licz od wybranego miejsca.')}
        {me.state === 'ok' && (far ? t('You are far from the area this offline list covers. Use the Google Maps search below.', 'Jesteś daleko od obszaru tej listy. Skorzystaj z wyszukiwania w Mapach Google poniżej.') : t('Sorted by distance from you.', 'Posortowane według odległości od ciebie.'))}
        {me.state === 'idle' && stay && t(`Sorted by distance from ${stay.name}.`, `Posortowane według odległości od ${stay.name}.`)}
      </p>
      <MapView pins={rows.map((r) => ({ id: r.id, label: r.name, lat: r.lat, lon: r.lon, tone: kind }))} me={me} selected={selected} onSelect={select} focus={from} />
      <ul class="places">
        {(selected ? [...rows].sort((a, b) => Number(b.id === selected) - Number(a.id === selected)) : rows).map((r) => (
          <li key={r.id} class={`spot ${r.id === selected ? 'open' : ''}`}>
            <button type="button" onClick={() => select(r.id)}><b>{r.name}</b><span>{distance(r.d, lang)}{r.hours === '24/7' ? `, ${t('open 24 hours', 'całą dobę')}` : ''}</span></button>
            <a class="btn" href={directions(r)} target="_blank" rel="noreferrer"><Icon name="route" size={18} />{t('Directions', 'Prowadź')}</a>
          </li>
        ))}
      </ul>
      <div class="pad">
        <a class="btn" href={`https://www.google.com/maps/search/${encodeURIComponent(KINDS[kind].query)}/@${from.lat},${from.lon},14z`} target="_blank" rel="noreferrer">{t('Search live in Google Maps', 'Szukaj na żywo w Mapach Google')}</a>
        {data && <p class="quiet">{t(`Offline list from OpenStreetMap, ${shortDay(data.updated, lang)}. Small shops may be missing.`, `Lista offline z OpenStreetMap, ${shortDay(data.updated, lang)}. Małych punktów może brakować.`)}</p>}
      </div>
    </>
  )
}
