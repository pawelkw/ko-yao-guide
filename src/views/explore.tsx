import { useMemo, useState } from 'preact/hooks'
import { useLang } from '../lib/i18n.ts'
import type { Trip } from '../lib/trip.ts'
import { AREAS, KIND_NAMES, placeName, PLACES, RATED_ON, type AreaId, type Kind } from '../data/places.ts'
import { Chips } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'
import { MapView } from '../ui/map.tsx'
import { PlaceRow } from '../ui/place-row.tsx'
import { daysFor } from '../ui/tiles.tsx'
import { km, usePosition, useSteady } from '../lib/geo.ts'
import { useStored } from '../lib/store.ts'
import { isoDay, now } from '../lib/time.ts'
import { daylightTides, toggleStar, useStars } from '../lib/plan.ts'
import { Unlock } from './unlock.tsx'

/** `saved` shows every starred place, whichever area it is in. */
export function Explore({ area, trip, onTrip }: { area: AreaId | 'saved'; trip: Trip | null; onTrip: (t: Trip) => void }) {
  const { t, p, lang } = useLang()
  const [kind, setKind] = useState<Kind>('see')
  const [map, setMap] = useState(false)
  const [open, setOpen] = useState<string>()
  const saved = useStars()
  // Kept in the list until the page is left, so a star removed by mistake can be put back.
  const [shown] = useState(saved)
  const starred = area === 'saved'
  const day = isoDay(now())
  const tides = useMemo(() => daylightTides(day), [day])
  const [gps, setGps] = useStored('gps', false)
  const me = usePosition(gps)
  const far = me.state === 'ok' && km(me, AREAS.noi) > 60
  const here = useSteady(me.state === 'ok' && !far ? me : undefined)
  const stayIn = (a: AreaId) => trip?.stays.find((s) => s.area === a)
  const groups = useMemo(() => (starred ? (Object.keys(AREAS) as AreaId[]) : [area]).map((a) => {
    const from = here ?? stayIn(a)
    const list = PLACES.filter((x) => x.area === a && (starred ? shown.includes(x.name) : x.kind === kind))
    return { a, from, list: from ? list.sort((x, y) => km(from, x) - km(from, y)) : list }
  }).filter((g) => g.list.length), [area, kind, trip, shown, here])
  const pins = groups.flatMap((g) => g.list).filter((x) => !x.approx).map((x) => ({ id: x.name, label: placeName(x, lang), lat: x.lat, lon: x.lon, tone: x.kind }))
  const stay = starred ? undefined : stayIn(area)
  const choose = (id: string) => {
    setOpen(id)
    requestAnimationFrame(() => document.getElementById(`p-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  if (!trip) return <><h1 class="page-title">{t('Explore', 'Odkrywaj')}</h1><Unlock onTrip={onTrip} /></>
  return (
    <>
      <div class="title-row">
        <h1 class="page-title">{t('Explore', 'Odkrywaj')}</h1>
        <a class="my-stars" href="#/explore/saved" aria-current={starred ? 'page' : undefined}><Icon name="star" size={20} />{t('Saved', 'Zapisane')} {saved.length}</a>
      </div>
      <nav class="areas" aria-label={t('Area', 'Miejsce')}>
        {(Object.keys(AREAS) as AreaId[]).map((a) => <a key={a} href={`#/explore/${a}`} aria-current={a === area ? 'page' : undefined}>{AREAS[a].name}</a>)}
      </nav>
      {!starred && (
        <>
          <p class="lead">{p(AREAS[area].intro)}</p>
          <Chips label={t('Type of place', 'Rodzaj miejsca')} value={kind} onPick={(k) => { setKind(k); setOpen(undefined) }} options={(Object.keys(KIND_NAMES) as Kind[]).map((k) => ({ id: k, name: p(KIND_NAMES[k]) }))} />
        </>
      )}
      {pins.length > 0 && (
        <div class="tools">
          <button class="btn map-toggle" type="button" onClick={() => setMap(!map)}><Icon name={map ? 'list' : 'map'} size={18} />{map ? t('List', 'Lista') : t('Map', 'Mapa')}</button>
          <div class="seg" role="group" aria-label={t('Measure distance', 'Licz odległość')}>
            <button type="button" aria-pressed={!gps} onClick={() => setGps(false)}>{t('From my stay', 'Od noclegu')}</button>
            <button type="button" aria-pressed={gps} onClick={() => setGps(true)}>{t('From me', 'Ode mnie')}</button>
          </div>
        </div>
      )}
      <p class="gps" role="status">
        {me.state === 'waiting' && t('Finding your position.', 'Ustalanie położenia.')}
        {me.state === 'denied' && t('Location is blocked for this app. Allow it in the phone settings. Until then distances are from your stay.', 'Lokalizacja jest zablokowana dla tej aplikacji. Włącz ją w ustawieniach telefonu. Na razie odległości są od noclegu.')}
        {me.state === 'failed' && t('No position yet, so distances are from your stay. Go outside and wait a moment.', 'Brak pozycji, więc odległości są od noclegu. Wyjdź na zewnątrz i chwilę poczekaj.')}
        {far && t('You are far from the islands, so distances are from your stay.', 'Jesteś daleko od wysp, więc odległości są od noclegu.')}
      </p>
      {map && pins.length > 0 && <MapView pins={pins} me={me} selected={open} onSelect={choose} focus={here ?? stay ?? AREAS[starred ? 'noi' : area]} />}
      {groups.map((g) => (
        <section key={g.a}>
          {starred && <h2 class="group">{AREAS[g.a].name}</h2>}
          <ul class="places">
            {g.list.map((x) => (
              <PlaceRow key={x.name} place={x} days={daysFor(trip, x.area)} tides={tides} away={g.from && km(g.from, x)} open={open === x.name} onToggle={() => setOpen(open === x.name ? undefined : x.name)}
                saved={saved.includes(x.name)} onSave={() => toggleStar(x.name)} />
            ))}
          </ul>
        </section>
      ))}
      {starred && !groups.length && <p class="lead">{t('Nothing saved yet. Tap the star next to a place to keep it here.', 'Nic tu jeszcze nie ma. Dotknij gwiazdki przy miejscu, a pojawi się tutaj.')}</p>}
      <p class="quiet pad">{here ? t('Distances are in a straight line from you. Tide times are for today.', 'Odległości w linii prostej od ciebie. Godziny pływów na dziś.') : stay ? t(`Distances are in a straight line from ${stay.name}. Tide times are for today.`, `Odległości w linii prostej od ${stay.name}. Godziny pływów na dziś.`) : t('Distances are in a straight line from where you stay in each area. Tide times are for today.', 'Odległości w linii prostej od noclegu w danej okolicy. Godziny pływów na dziś.')} {t('Opening hours change often, so check before a long ride.', 'Godziny otwarcia często się zmieniają, sprawdźcie przed dłuższym dojazdem.')} {t(`Google ratings as of ${RATED_ON[0]}.`, `Oceny Google z ${RATED_ON[1]}.`)}</p>
    </>
  )
}
