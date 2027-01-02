import type { T } from '../lib/i18n.ts'

export type Release = { version: string; date: string; changes: T[] }

/** Newest first, and package.json carries the same version as the first entry. Minor: something new. Patch: fixes and improvements.
 *  Public, so no dates, places or names from the itinerary. */
export const CHANGELOG: [Release, ...Release[]] = [
  { version: '1.5.0', date: '2027-01-02', changes: [
    ['Thai read aloud: phrases, numbers, dishes, allergy cards and driver cards, also slowly and offline.', 'Tajski na głos: rozmówki, liczby, dania, karty alergii i karty dla kierowcy, także wolniej i bez internetu.'],
    ['This list of changes, and a version number.', 'Ta lista zmian i numer wersji.'],
  ] },
  { version: '1.4.0', date: '2027-01-01', changes: [
    ['67 more dishes, 167 in total, with more seafood and southern and Phuket specialities.', '67 nowych dań, razem 167, w tym więcej owoców morza oraz specjałów z południa i z Phuket.'],
  ] },
  { version: '1.3.1', date: '2027-01-01', changes: [
    ['The menu scanner recognises more dishes and is faster.', 'Skaner menu rozpoznaje więcej dań i działa szybciej.'],
  ] },
  { version: '1.3.0', date: '2027-01-01', changes: [
    ['Dish guide: 100 dishes with photos, flavour, heat, ingredients and allergens.', 'Przewodnik po daniach: 100 dań ze zdjęciami, smakiem, ostrością, składnikami i alergenami.'],
    ['Menu scanner that finds dishes in a photo, on the phone and offline.', 'Skaner menu, który znajduje dania na zdjęciu, w telefonie i bez internetu.'],
  ] },
  { version: '1.2.1', date: '2026-12-27', changes: [
    ['Map icons show offline.', 'Ikony na mapie widać także bez internetu.'],
    ['Clearer installation steps on Android.', 'Jaśniejsza instrukcja instalacji na Androidzie.'],
  ] },
  { version: '1.2.0', date: '2026-12-27', changes: [
    ['First run guides you through installing, the passphrase and saving for offline use.', 'Pierwsze uruchomienie prowadzi przez instalację, hasło i zapis do użytku offline.'],
    ['Your position on the Explore map, and distances from the stay or from you.', 'Twoja pozycja na mapie w Odkrywaj oraz odległości od noclegu albo od ciebie.'],
  ] },
  { version: '1.1.1', date: '2026-12-27', changes: [
    ['The list of places is encrypted together with the itinerary.', 'Lista miejsc jest zaszyfrowana razem z planem podróży.'],
  ] },
  { version: '1.1.0', date: '2026-12-27', changes: [
    ['More restaurants, cafés and smoothie places on both Yao islands, with Google ratings.', 'Więcej restauracji, kawiarni i miejsc ze smoothie na obu wyspach Yao, z ocenami Google.'],
    ['Corrected map positions. Closed and poorly rated places are gone.', 'Poprawione położenie na mapie. Usunięte miejsca zamknięte i słabo oceniane.'],
  ] },
  { version: '1.0.0', date: '2026-12-27', changes: [
    ['First version: day plan, places with saved stars, offline map, what is nearby, tides and weather.', 'Pierwsza wersja: plan dni, miejsca z gwiazdkami, mapa offline, co jest w pobliżu, pływy i pogoda.'],
    ['Thai phrases, allergy cards, baht converter, checklist and SOS.', 'Rozmówki tajskie, karty alergii, przelicznik batów, lista przed wyjazdem i SOS.'],
    ['Plans shared between phones with a QR code or text.', 'Plan przenoszony między telefonami kodem QR lub tekstem.'],
  ] },
]
