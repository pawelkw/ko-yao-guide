import { useState } from 'preact/hooks'
import { useLang } from '../lib/i18n.ts'
import type { Trip } from '../lib/trip.ts'
import { AREAS, type AreaId } from '../data/places.ts'
import { CHECKLIST } from '../data/guide.ts'
import { TideScene } from '../ui/tide-scene.tsx'
import { Band } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'
import { areasOn, DayTiles } from '../ui/tiles.tsx'
import { StayActions } from '../ui/stay-actions.tsx'
import { Unlock } from './unlock.tsx'
import { clock, daysBetween, isoDay, longDay, now, plural, shortDay, TH, weekday, addDays, dayStart } from '../lib/time.ts'
import { sun } from '../lib/sun.ts'
import { useWeather } from '../lib/online.ts'
import { load, useStored, useTick } from '../lib/store.ts'

const sky = (code: number): [string, string] =>
  code === 0 ? ['Clear', 'Bezchmurnie'] : code <= 2 ? ['Partly cloudy', 'Częściowe zachmurzenie'] : code === 3 ? ['Cloudy', 'Pochmurno']
  : code <= 48 ? ['Fog', 'Mgła'] : code <= 57 ? ['Drizzle', 'Mżawka'] : code <= 67 || (code >= 80 && code <= 82) ? ['Rain', 'Deszcz'] : code >= 95 ? ['Thunderstorms', 'Burze'] : ['Mixed', 'Zmiennie']

export function Today({ trip, onTrip }: { trip: Trip | null; onTrip: (t: Trip) => void }) {
  useTick(60_000)
  const { t, p, lang } = useLang()
  const at = now()
  const day = isoDay(at)
  const [chosen, setChosen] = useStored<AreaId>('area', 'noi')
  const [dismissed, setDismissed] = useState(false)
  const weather = useWeather()

  const today = trip?.days.find((d) => d.date === day)
  const stay = trip?.stays.find((s) => day >= s.from && day < s.to)
  const area = today?.area ?? chosen
  const place = AREAS[area]
  const before = trip && at < Date.parse(trip.start)
  const after = trip && at > Date.parse(trip.end)
  const sunTimes = sun(dayStart(day), place.lat, place.lon)

  const flight = trip?.flights.find((f) => Date.parse(f.arr) > at)
  const transfer = trip?.transfers.find((x) => x.date === day)
  const flightSoon = flight && Date.parse(flight.dep) - at < 24 * 3_600_000
  const cardOpens = trip ? Date.parse(trip.arrival) - 72 * 3_600_000 : 0
  const done = load<Record<string, boolean>>('checks', {})
  const all = CHECKLIST.flatMap((g) => g.list)
  const left = all.filter((c) => !done[c.id]).length
  const forecast = weather?.value[area]
  const days = [0, 1, 2, 3, 4].map((n) => addDays(day, n)).filter((d) => forecast?.[d])

  const title = before
    ? plural(Math.max(0, daysBetween(isoDay(at, 'Europe/Warsaw'), trip.days[0].date)), lang, ['day to go', 'days to go'], ['dzień do wylotu', 'dni do wylotu', 'dni do wylotu'])
    : today?.title && !after ? p(today.title) : place.name

  return (
    <>
      <TideScene day={day} at={at} place={place}>
        <p>{longDay(day, lang)}, {clock(at)} {t('in Thailand', 'w Tajlandii')}</p>
        <h1>{title}</h1>
        <p>{title !== place.name && <>{today?.area ? place.name : t(`Tide at ${place.name}`, `Pływy przy ${place.name}`)}. </>}{t('Sunrise', 'Wschód')} {clock(sunTimes.rise)}, {t('sunset', 'zachód')} {clock(sunTimes.set)}.</p>
      </TideScene>

      {!trip && !dismissed && <Unlock onTrip={onTrip} onLater={() => setDismissed(true)} />}

      {before && at < Date.parse(trip.arrival) && !done.tdac && (
        <Band title={t('Arrival card', 'Karta wjazdowa')}>
          <p>{at < cardOpens
            ? t(`You can submit it from ${longDay(isoDay(cardOpens), lang)}, ${clock(cardOpens, 'Europe/Warsaw')} Polish time. Everyone needs their own.`, `Można ją wysłać od: ${longDay(isoDay(cardOpens), lang)}, ${clock(cardOpens, 'Europe/Warsaw')} czasu polskiego. Każdy wypełnia własną.`)
            : t('The form is open now. Everyone needs their own, and it is free.', 'Formularz jest już dostępny. Każdy wypełnia własny, bezpłatnie.')}</p>
          <div class="actions"><a class="btn main" href="https://tdac.immigration.go.th" target="_blank" rel="noreferrer">{t('Open the official form', 'Otwórz oficjalny formularz')}</a></div>
        </Band>
      )}
      {before && (
        <Band title={t('Get ready', 'Przygotowania')}>
          <p>{left ? plural(left, lang, ['thing left on the checklist', 'things left on the checklist'], ['rzecz została na liście', 'rzeczy zostały na liście', 'rzeczy zostało na liście']) : t('Everything on the checklist is done.', 'Wszystko z listy jest gotowe.')}.</p>
          <div class="actions"><a class="btn" href="#/guide/checklist">{t('Open checklist', 'Otwórz listę')}</a></div>
        </Band>
      )}

      {flight && flightSoon && (
        <Band title={t('Next flight', 'Najbliższy lot')}>
          <a class="next-up" href="#/plan">
            <Icon name="plane" />
            <span><b>{flight.no}, {clock(Date.parse(flight.dep), flight.depTz)}</b><br />{flight.from} {t('to', 'do')} {flight.to}</span>
          </a>
          <p>{p(flight.note)}</p>
        </Band>
      )}
      {transfer && (
        <Band title={p(transfer.title)}>
          <p>{p(transfer.duration)}.</p>
          {transfer.times && <Times times={transfer.times} day={day} at={at} />}
          <div class="actions"><a class="btn" href={`#/plan/${transfer.id}`}>{t('Steps and prices', 'Kroki i ceny')}</a></div>
        </Band>
      )}
      {trip && today && !before && !after && (today.note || areasOn(trip, today).length > 0) && (
        <Band title={t('Plan for today', 'Plan na dziś')}>
          {today.note && <p>{p(today.note)}</p>}
          <DayTiles trip={trip} day={today} />
        </Band>
      )}
      {stay && <Band title={t('Tonight', 'Dzisiejszy nocleg')}><h3>{stay.name}</h3><p>{p(stay.note)}</p><StayActions stay={stay} /></Band>}

      <Band title={t('Weather', 'Pogoda')} action={!today?.area && (
        <select aria-label={t('Area', 'Miejsce')} value={chosen} onChange={(e) => setChosen(e.currentTarget.value as AreaId)}>
          {(Object.keys(AREAS) as AreaId[]).map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
        </select>
      )}>
        {days.length ? (
          <>
            <ul class="weather">
              {days.map((d) => {
                const w = forecast![d]
                return <li key={d}><b>{d === day ? t('Today', 'Dziś') : weekday(d, lang)}</b><span class="deg">{w.max}°</span><span>{p(sky(w.code))}</span><span>{t('rain', 'deszcz')} {w.rain}%</span><span>UV {w.uv}</span></li>
              })}
            </ul>
            <p class="quiet">{t('Updated', 'Zaktualizowano')} {shortDay(isoDay(weather!.at), lang)}, {clock(weather!.at, Intl.DateTimeFormat().resolvedOptions().timeZone || TH)}.</p>
          </>
        ) : <p>{weather ? t('No saved forecast reaches this day yet. Connect to refresh it.', 'Zapisana prognoza nie obejmuje jeszcze tego dnia. Połącz się, aby ją odświeżyć.') : t('The forecast appears after the first connection to the internet.', 'Prognoza pojawi się po pierwszym połączeniu z internetem.')}</p>}
      </Band>
    </>
  )
}

export function Times({ times, day, at }: { times: string[]; day: string; at: number }) {
  const { t } = useLang()
  const ms = times.map((x) => Date.parse(`${day}T${x}:00+07:00`))
  const next = ms.findIndex((x) => x > at)
  const live = isoDay(at) === day
  return (
    <ul class="times" aria-label={t('Departures', 'Odjazdy')}>
      {times.map((x, i) => <li key={x} class={live ? (i === next ? 'next' : ms[i] <= at ? 'gone' : '') : ''}>{x}</li>)}
    </ul>
  )
}
