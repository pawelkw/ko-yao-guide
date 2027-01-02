import { useLang } from '../lib/i18n.ts'
import { useOffline } from '../lib/offline.ts'
import { usePack } from '../lib/pack.ts'
import { CHANGELOG } from '../data/changelog.ts'
import { fullDay } from '../lib/time.ts'
import { Band } from '../ui/bits.tsx'

export function About({ onLock }: { onLock: () => void }) {
  const { t, lang } = useLang()
  const off = useOffline(), pack = usePack()
  return (
    <>
      <Band title={t('Offline', 'Tryb offline')}>
        <p>{off.ready ? t('Everything is saved on this phone, including the map. You can switch to flight mode.', 'Wszystko jest zapisane na telefonie, razem z mapą. Można włączyć tryb samolotowy.')
          : off.failed ? t('Saving was interrupted. Reopen the app with a good connection to finish.', 'Zapisywanie zostało przerwane. Otwórz aplikację ponownie przy dobrym połączeniu.')
          : `${t('Saving for offline use:', 'Zapisywanie do użytku offline:')} ${Math.round(off.progress * 100)}%`}</p>
        {off.ready && <p>{pack.ready ? t('The menu scanner is saved too.', 'Skaner menu też jest zapisany.') : pack.failed ? t('The menu scanner is not saved yet. Open the app with a good connection to finish.', 'Skaner menu nie jest jeszcze zapisany. Otwórz aplikację przy dobrym połączeniu, żeby dokończyć.') : `${t('Saving the menu scanner:', 'Zapisywanie skanera menu:')} ${Math.round(pack.progress * 100)}%`}</p>}
      </Band>
      <Band title={t('Version', 'Wersja')}>
        <p>{CHANGELOG[0].version}, {fullDay(CHANGELOG[0].date, lang)}. <a href="#/guide/changes">{t('What’s new', 'Co nowego')}</a></p>
      </Band>
      <Band title={t('Privacy', 'Prywatność')}>
        <p>{t('No accounts and no tracking. Your location, plan, ticks and saved places stay on this phone unless you share the plan with a code. Camera images and menu photos are never saved or sent. When online, the app asks Open-Meteo for the weather in fixed areas and Frankfurter for exchange rates.', 'Bez kont i śledzenia. Lokalizacja, plan, zaznaczenia i zapisane miejsca zostają na telefonie, chyba że sami przekażecie plan kodem. Obraz z aparatu i zdjęcia menu nie są zapisywane ani wysyłane. Po połączeniu aplikacja pyta Open-Meteo o pogodę dla stałych obszarów i Frankfurter o kursy walut.')}</p>
        <div class="actions"><button class="btn" type="button" onClick={() => confirm(t('Lock the itinerary on this phone? You will need the passphrase to open it again.', 'Zablokować plan na tym telefonie? Do ponownego otwarcia potrzebne będzie hasło.')) && onLock()}>{t('Lock itinerary', 'Zablokuj plan')}</button></div>
      </Band>
      <Band title={t('Sources', 'Źródła')}>
        <p>{t('Map and shops: OpenStreetMap contributors, Protomaps. Weather: Open-Meteo. Rates: Frankfurter. Tides: calculated from Ko Taphao Noi gauge readings (University of Hawaii Sea Level Center), usually within about 15 minutes. Not for navigation. Menu scanner: PaddleOCR models and ONNX Runtime. Dish photos: the authors named under each picture, mostly from Wikimedia Commons, cropped. Recordings: computer voices from MakHamTTS (PyThaiNLP).', 'Mapa i sklepy: współtwórcy OpenStreetMap, Protomaps. Pogoda: Open-Meteo. Kursy: Frankfurter. Pływy: obliczone z odczytów stacji Ko Taphao Noi (University of Hawaii Sea Level Center), zwykle z dokładnością do ok. 15 minut. Nie służą do nawigacji. Skaner menu: modele PaddleOCR i ONNX Runtime. Zdjęcia dań: autorzy podpisani pod zdjęciami, głównie z Wikimedia Commons, kadrowane. Nagrania: głosy komputerowe MakHamTTS (PyThaiNLP).')}</p>
      </Band>
    </>
  )
}
