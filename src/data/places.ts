import type { Lang, T } from '../lib/i18n.ts'

export type AreaId = 'pkn' | 'noi' | 'yai' | 'nai'
export type Kind = 'see' | 'do' | 'eat' | 'sweet'
export type Place = {
  area: AreaId
  kind: Kind
  /** Also the id in saved plans and the search term. */
  name: string
  /** Polish name, for places whose name is a description. */
  pl?: string
  lat: number
  lon: number
  text: T
  /** Water level at which the place is at its best. */
  tide?: 'low' | 'high'
  sunset?: true
  /** Smoothies or fruit shakes come up repeatedly in the reviews. */
  smoothies?: true
  /** Too far or too steep to reach comfortably on foot from the main places to stay. */
  ride?: true
  /** Exact position unverified: kept off the map and opened by name instead. */
  approx?: true
  /** Google Maps stars and number of reviews, as read on RATED_ON. */
  rating?: [number, number]
  /** What to search for when Google Maps only knows the place by its Thai name. */
  query?: string
}

export const RATED_ON: T = ['27 December 2026', '27 grudnia 2026']

export const KIND_NAMES: Record<Kind, T> = { see: ['See', 'Zobacz'], do: ['Do', 'Zrób'], eat: ['Eat', 'Zjedz'], sweet: ['Cafés, smoothies, dessert', 'Kawa, smoothie, desery'] }

export const AREAS: Record<AreaId, { name: string; lat: number; lon: number; intro: T }> = {
  pkn: { name: 'Bang Rong', lat: 8.048, lon: 98.41, intro: ['A fishing village in the mangroves on Phuket’s quiet north-east side, and the pier for the Yao islands.', 'Rybacka wioska wśród mangrowców na spokojnym północnym wschodzie Phuket. Stąd pływają łodzie na wyspy Yao.'] },
  noi: { name: 'Ko Yao Noi', lat: 8.118, lon: 98.612, intro: ['The smaller, livelier sister: rice fields, village cafés and east-coast beaches facing the Krabi cliffs. Beaches are tidal, so check the water first.', 'Mniejsza i żywsza z sióstr: pola ryżowe, wiejskie kawiarnie i plaże z widokiem na skały Krabi. Plaże zależą od pływów, więc najpierw sprawdźcie wodę.'] },
  yai: { name: 'Ko Yao Yai', lat: 8.02, lon: 98.587, intro: ['Twice the size and emptier: rubber trees, fishing villages, a famous sandbar in the north and the best swimming beach in the west.', 'Dwa razy większa i bardziej pusta: kauczukowce, wioski rybackie, słynna łacha na północy i najlepsza plaża do pływania na zachodzie.'] },
  nai: { name: 'Nai Yang', lat: 8.092, lon: 98.301, intro: ['A long beach shaded by casuarina trees in Sirinat National Park, right next to the airport.', 'Długa plaża w cieniu kazuaryn w parku narodowym Sirinat, tuż obok lotniska.'] },
}

/** Empty until the trip is unlocked: the list is sealed together with the itinerary. */
export let PLACES: Place[] = []
export const setPlaces = (list: Place[]) => { PLACES = list }

export const placeName = (x: Place, lang: Lang) => (lang === 'pl' && x.pl) || x.name
