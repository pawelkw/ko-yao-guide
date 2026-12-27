import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { useLang } from '../lib/i18n.ts'
import { directions, distance, heading, km, lookup } from '../lib/geo.ts'
import type { Trip, TripDay } from '../lib/trip.ts'
import { AREAS, KIND_NAMES, placeName, PLACES, type AreaId, type Kind, type Place } from '../data/places.ts'
import { add, daysWith, move, remove, shift, usePlan, useStars } from '../lib/plan.ts'
import { longDay, shortDay } from '../lib/time.ts'
import { daylightTides } from '../lib/plan.ts'
import { Chips } from './bits.tsx'
import { Icon } from './icons.tsx'
import { PlaceTags } from './place-row.tsx'

/** On a moving day the morning is still spent in the previous area. */
export function areasOn(trip: Trip, d: TripDay): AreaId[] {
  if (!d.area || d === trip.days.at(-1)) return []
  const before = trip.days[trip.days.indexOf(d) - 1]?.area
  return before && before !== d.area ? [d.area, before] : [d.area]
}
export const daysFor = (trip: Trip, area: AreaId) => trip.days.filter((d) => areasOn(trip, d).includes(area)).map((d) => d.date)

export function DayTiles({ trip, day }: { trip: Trip; day: TripDay }) {
  const { t, lang } = useLang()
  const plan = usePlan()
  const [open, setOpen] = useState<string>()
  const [picking, setPicking] = useState(false)
  const tides = useMemo(() => daylightTides(day.date), [day.date])
  const areas = areasOn(trip, day)
  const list = (plan[day.date] ?? []).flatMap((n) => PLACES.find((x) => x.name === n) ?? [])
  if (!areas.length) return null

  return (
    <div class="day-tiles">
      {list.length > 0 && (
        <ol class="tiles">
          {list.map((x, i) => (
            <li key={x.name} class={`tile ${x.kind}`}>
              <button type="button" class="tile-head" aria-expanded={open === x.name} onClick={() => setOpen(open === x.name ? undefined : x.name)}>
                <b>{placeName(x, lang)}</b>
                <PlaceTags place={x} tides={tides} />
              </button>
              {open === x.name && <TileMenu place={x} date={day.date} days={daysFor(trip, x.area)} first={i === 0} last={i === list.length - 1} />}
            </li>
          ))}
        </ol>
      )}
      <button type="button" class="slot" onClick={() => setPicking(true)}><Icon name="plus" size={20} />{t('Add to this day', 'Dodaj do tego dnia')}</button>
      {picking && <Picker trip={trip} day={day} areas={areas} title={longDay(day.date, lang)} onClose={() => setPicking(false)} />}
    </div>
  )
}

function TileMenu({ place, date, days, first, last }: { place: Place; date: string; days: string[]; first: boolean; last: boolean }) {
  const { t, p, lang } = useLang()
  return (
    <div class="tile-body">
      <p>{p(place.text)}</p>
      <div class="actions">
        {place.approx
          ? <a class="btn" href={lookup(`${place.name} ${AREAS[place.area].name}`)} target="_blank" rel="noreferrer">{t('Find on Google Maps', 'Znajdź w Mapach Google')}</a>
          : <a class="btn main" href={directions(place)} target="_blank" rel="noreferrer"><Icon name="route" size={18} />{t('Directions', 'Prowadź')}</a>}
        {!first && <button type="button" class="btn" onClick={() => shift(date, place.name, -1)}>{t('Move up', 'Wyżej')}</button>}
        {!last && <button type="button" class="btn" onClick={() => shift(date, place.name, 1)}>{t('Move down', 'Niżej')}</button>}
        <select aria-label={t('Move to another day', 'Przenieś na inny dzień')} value="" onChange={(e) => move(date, e.currentTarget.value, place.name)}>
          <option value="" disabled>{t('Other day', 'Inny dzień')}</option>
          {days.filter((d) => d !== date).map((d) => <option key={d} value={d}>{longDay(d, lang)}</option>)}
        </select>
        <button type="button" class="btn" onClick={() => remove(date, place.name)}>{t('Remove', 'Usuń')}</button>
      </div>
    </div>
  )
}

function Picker({ trip, day, areas, title, onClose }: { trip: Trip; day: TripDay; areas: AreaId[]; title: string; onClose: () => void }) {
  const { t, p, lang } = useLang()
  const plan = usePlan()
  const ref = useRef<HTMLDialogElement>(null)
  const [area, setArea] = useState(areas[0])
  const [kind, setKind] = useState<Kind | 'all' | 'saved'>('all')
  const saved = useStars()
  const tides = useMemo(() => daylightTides(day.date), [day.date])
  useEffect(() => { ref.current?.showModal() }, [])

  const tips = day.rec ?? []
  const here = plan[day.date] ?? []
  const stay = trip.stays.find((s) => s.area === area)
  const list = PLACES.filter((x) => x.area === area && (kind === 'all' || (kind === 'saved' ? saved.includes(x.name) : x.kind === kind)))
    .sort((a, b) => Number(tips.includes(b.name)) - Number(tips.includes(a.name)) || (stay ? km(stay, a) - km(stay, b) : 0))

  return (
    <dialog class="picker" ref={ref} onClose={onClose} aria-label={title}>
      <header>
        <h2 tabIndex={-1} autofocus>{title}</h2>
        <button type="button" class="btn main" onClick={() => ref.current?.close()}>{t('Done', 'Gotowe')}</button>
      </header>
      {areas.length > 1 && <Chips label={t('Area', 'Miejsce')} value={area} onPick={setArea} options={areas.map((a) => ({ id: a, name: AREAS[a].name }))} />}
      <Chips label={t('Type of place', 'Rodzaj miejsca')} value={kind} onPick={setKind} options={[{ id: 'all', name: t('All', 'Wszystko') }, { id: 'saved', name: `★ ${t('Saved', 'Zapisane')}` }, ...(Object.keys(KIND_NAMES) as Kind[]).map((k) => ({ id: k, name: p(KIND_NAMES[k]) }))]} />
      {stay && list.length > 0 && <p class="quiet from-stay">{t(`Distances in a straight line from ${stay.name}.`, `Odległości w linii prostej od: ${stay.name}.`)}</p>}
      {!list.length && <p class="lead">{t('Nothing saved in this area yet. Tap the star next to a place in Explore.', 'Nie ma tu jeszcze zapisanych miejsc. Dotknij gwiazdki przy miejscu w zakładce Odkrywaj.')}</p>}
      <ul>
        {list.map((x) => {
          const chosen = here.includes(x.name)
          const others = daysWith(plan, x.name).filter((d) => d !== day.date)
          return (
            <li key={x.name}>
              <button type="button" class={`choice ${x.kind}`} aria-pressed={chosen} onClick={() => (chosen ? remove : add)(day.date, x.name)}>
                <span class="choice-text">
                  <b>{placeName(x, lang)}</b>
                  {stay && !x.approx && <span class="far-off">{distance(km(stay, x), lang)} {p(heading(stay, x))}</span>}
                  <span>{p(x.text)}</span>
                  <PlaceTags place={x} tides={tides} tip={tips.includes(x.name)} />
                  {others.length > 0 && <small>{t('Already planned:', 'Już w planie:')} {others.map((d) => shortDay(d, lang)).join(', ')}</small>}
                </span>
                <span class="mark"><Icon name={chosen ? 'check' : 'plus'} size={22} /></span>
              </button>
            </li>
          )
        })}
      </ul>
    </dialog>
  )
}

export function AddToDay({ place, days }: { place: Place; days: string[] }) {
  const { t, lang } = useLang()
  const plan = usePlan()
  const taken = daysWith(plan, place.name)
  return (
    <>
      <select aria-label={t('Add to plan', 'Dodaj do planu')} value="" onChange={(e) => { add(e.currentTarget.value, place.name); e.currentTarget.value = '' }}>
        <option value="" disabled>{t('Add to plan', 'Dodaj do planu')}</option>
        {days.filter((d) => !taken.includes(d)).map((d) => <option key={d} value={d}>{longDay(d, lang)}</option>)}
      </select>
      {taken.length > 0 && <p class="in-plan" role="status">{t('In the plan:', 'W planie:')} {taken.map((d) => shortDay(d, lang)).join(', ')}</p>}
    </>
  )
}
