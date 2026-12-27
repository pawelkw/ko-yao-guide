import { useEffect, useMemo } from 'preact/hooks'
import { useLang } from '../lib/i18n.ts'
import type { Flight, Transfer, Trip } from '../lib/trip.ts'
import { AREAS } from '../data/places.ts'
import { clock, daysBetween, dayStart, isoDay, longDay, now, plural, shortDay } from '../lib/time.ts'
import { extremes } from '../lib/tide.ts'
import { Icon } from '../ui/icons.tsx'
import { StayActions } from '../ui/stay-actions.tsx'
import { DayTiles } from '../ui/tiles.tsx'
import { Times } from './today.tsx'
import { Sync } from './sync.tsx'
import { Unlock } from './unlock.tsx'

export function Plan({ trip, onTrip, focus }: { trip: Trip | null; onTrip: (t: Trip) => void; focus?: string }) {
  const { t, p, lang } = useLang()
  const day = isoDay(now())
  const tides = useMemo(() => Object.fromEntries((trip?.days ?? []).map((d) => [d.date, extremes(dayStart(d.date) + 5.5 * 3_600_000, dayStart(d.date) + 19 * 3_600_000)])), [trip])
  useEffect(() => {
    const target = document.getElementById(focus ?? `d-${day}`)
    if (target instanceof HTMLDetailsElement) target.open = true
    target?.scrollIntoView({ block: 'start' })
  }, [trip, focus])

  if (!trip) return <><h1 class="page-title">{t('Plan', 'Plan')}</h1><Unlock onTrip={onTrip} /></>
  if (focus === 'sync') return <Sync trip={trip} />
  return (
    <>
      <div class="title-row"><h1 class="page-title">{t('Plan', 'Plan')}</h1><a class="btn" href="#/plan/sync"><Icon name="scan" size={18} />{t('Sync phones', 'Synchronizuj telefony')}</a></div>
      <p class="lead">{shortDay(trip.days[0].date, lang)} {t('to', 'do')} {shortDay(trip.days.at(-1)!.date, lang)}. {t(`Checked baggage: ${trip.baggageKg} kg each.`, `Bagaż rejestrowany: po ${trip.baggageKg} kg na osobę.`)} {t('Fill each day with things from the list. Your plan is saved on this phone.', 'Każdy dzień uzupełnijcie kafelkami z listy. Plan zapisuje się na tym telefonie.')}</p>
      <ol class="route">
        {trip.days.map((d) => {
          const flights = trip.flights.filter((f) => isoDay(Date.parse(f.dep), f.depTz) === d.date)
          const transfer = trip.transfers.find((x) => x.date === d.date)
          const stay = trip.stays.find((s) => s.from === d.date)
          return (
            <li key={d.date} id={`d-${d.date}`} class={`${d.area ?? ''} ${d.date === day ? 'now' : d.date < day ? 'past' : ''}`}>
              <h2>{d.title ? <><small>{longDay(d.date, lang)}</small>{p(d.title)}</> : <><small>{d.area && AREAS[d.area].name}</small><span class="cap">{longDay(d.date, lang)}</span></>}</h2>
              {flights[0] && d.date === isoDay(Date.parse(trip.end)) && transfer && <TransferCard x={transfer} />}
              {flights.map((f) => <FlightRow key={f.no} f={f} />)}
              {transfer && !(flights[0] && d.date === isoDay(Date.parse(trip.end))) && <TransferCard x={transfer} />}
              {stay && (
                <div class="stay">
                  <h3><Icon name="bed" size={22} />{stay.name}</h3>
                  <p>{AREAS[stay.area].name}, {plural(daysBetween(stay.from, stay.to), lang, ['night', 'nights'], ['noc', 'noce', 'nocy'])}, {t('until', 'do')} {shortDay(stay.to, lang)}. {p(stay.note)}</p>
                  <StayActions stay={stay} />
                </div>
              )}
              {d.note && <p>{p(d.note)}</p>}
              {(d.area === 'noi' || d.area === 'yai') && (
                <p class="tags">{tides[d.date].map((x) => <span key={x.at} class={`tag water ${x.high ? '' : 'low'}`}>{x.high ? t('High tide', 'Przypływ') : t('Low tide', 'Odpływ')} {clock(x.at)}</span>)}</p>
              )}
              <DayTiles trip={trip} day={d} />
            </li>
          )
        })}
      </ol>
    </>
  )
}

function FlightRow({ f }: { f: Flight }) {
  const { t, p, lang } = useLang()
  const nextDay = isoDay(Date.parse(f.arr), f.arrTz) !== isoDay(Date.parse(f.dep), f.depTz)
  const min = (Date.parse(f.arr) - Date.parse(f.dep)) / 60_000
  return (
    <div class="flight">
      <h3><Icon name="plane" size={22} />{f.no}</h3>
      <div class="legs">
        <span><b>{clock(Date.parse(f.dep), f.depTz)}</b>{f.from}{f.terminal && <small>{t('Terminal', 'Terminal')} {f.terminal}</small>}</span>
        <span class="fly">{Math.floor(min / 60)} {t('h', 'godz.')} {min % 60 ? `${min % 60} min` : ''}</span>
        <span><b>{clock(Date.parse(f.arr), f.arrTz)}</b>{f.to}{nextDay && <small>{shortDay(isoDay(Date.parse(f.arr), f.arrTz), lang)}</small>}</span>
      </div>
      <p>{p(f.note)}</p>
    </div>
  )
}

function TransferCard({ x }: { x: Transfer }) {
  const { t, p } = useLang()
  return (
    <details class="transfer" id={x.id}>
      <summary><Icon name="boat" size={22} /><span><b>{p(x.title)}</b><br />{p(x.duration)}</span></summary>
      {x.times && <Times times={x.times} day={x.date} at={now()} />}
      {x.timesNote && <p>{p(x.timesNote)}</p>}
      <p><b>{t('Price', 'Cena')}:</b> {p(x.price)}</p>
      <ol>{x.steps.map((s) => <li key={s[0]}>{p(s)}</li>)}</ol>
      <p class="quiet">{t('Times and prices checked online on 27 December 2026. Confirm locally the day before.', 'Godziny i ceny sprawdzone w internecie 27 grudnia 2026 r. Dzień wcześniej potwierdźcie na miejscu.')}</p>
    </details>
  )
}
