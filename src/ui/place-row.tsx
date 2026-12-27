import { useLang } from '../lib/i18n.ts'
import { directions, distance, lookup } from '../lib/geo.ts'
import { AREAS, placeName, type Place } from '../data/places.ts'
import type { Extreme } from '../lib/tide.ts'
import { clock } from '../lib/time.ts'
import { Icon } from './icons.tsx'
import { AddToDay } from './tiles.tsx'

export function PlaceRow({ place, away, tides, open, onToggle, saved, onSave, days }: {
  place: Place; away?: number; tides: Extreme[]; open: boolean; onToggle: () => void; saved: boolean; onSave: () => void; days?: string[]
}) {
  const { t, p, lang } = useLang()
  return (
    <li class={`place ${open ? 'open' : ''}`} id={`p-${place.name}`}>
      <div class="place-top">
      <button type="button" class="place-head" aria-expanded={open} onClick={onToggle}>
        <span class="place-name">{placeName(place, lang)}</span>
        {away !== undefined && !place.approx && <span class="away">{distance(away, lang)}</span>}
        <span class="place-text">{p(place.text)}</span>
        <PlaceTags place={place} tides={tides} />
      </button>
      <button type="button" class="star" aria-pressed={saved} aria-label={`${t('Save', 'Zapisz')}: ${placeName(place, lang)}`} onClick={onSave}><Icon name="star" size={26} /></button>
      </div>
      {open && (
        <div class="actions">
          {!place.approx && <a class="btn main" href={directions(place)} target="_blank" rel="noreferrer"><Icon name="route" size={18} />{t('Directions', 'Prowadź')}</a>}
          <a class="btn" href={lookup(`${place.query ?? place.name} ${AREAS[place.area].name}`)} target="_blank" rel="noreferrer">{t('Hours and reviews', 'Godziny i opinie')}</a>
          {days && days.length > 0 && <AddToDay place={place} days={days} />}
        </div>
      )}
    </li>
  )
}

export function PlaceTags({ place, tides, tip }: { place: Place; tides: Extreme[]; tip?: boolean }) {
  const { t, lang } = useLang()
  const best = place.tide ? tides.filter((x) => x.high === (place.tide === 'high')).map((x) => clock(x.at)) : []
  if (!best.length && !place.sunset && !tip && !place.rating && !place.smoothies) return null
  return (
    <span class="tags">
      {tip && <span class="tag tip">{t('Recommended', 'Polecane')}</span>}
      {place.rating && <span class="tag rating">Google {place.rating[0].toLocaleString(lang, { minimumFractionDigits: 1 })} <small>({place.rating[1].toLocaleString(lang)})</small></span>}
      {place.smoothies && <span class="tag fruit">Smoothie</span>}
      {best.length > 0 && <span class="tag water">{place.tide === 'high' ? t('High tide', 'Przypływ') : t('Low tide', 'Odpływ')} {best.join(t(' and ', ' i '))}</span>}
      {place.sunset && <span class="tag sun">{t('Good at sunset', 'Dobre o zachodzie')}</span>}
    </span>
  )
}
