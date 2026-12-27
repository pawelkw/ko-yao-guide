import { useEffect, useState } from 'preact/hooks'
import { useLang } from '../lib/i18n.ts'
import { useOffline } from '../lib/offline.ts'
import { Band } from '../ui/bits.tsx'
import { installed } from './unlock.tsx'

type InstallEvent = Event & { prompt: () => Promise<unknown> }
let pending: InstallEvent | undefined
const heard = new Set<() => void>()
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pending = e as InstallEvent; heard.forEach((f) => f()) })

export function About({ onLock }: { onLock: () => void }) {
  const { t } = useLang()
  const off = useOffline()
  const [, redraw] = useState(0)
  useEffect(() => { const f = () => redraw((n) => n + 1); heard.add(f); return () => { heard.delete(f) } }, [])
  return (
    <>
      <Band title={t('Offline', 'Tryb offline')}>
        <p>{off.ready ? t('Everything is saved on this phone, including the map. You can switch to flight mode.', 'Wszystko jest zapisane na telefonie, razem z mapą. Można włączyć tryb samolotowy.')
          : off.failed ? t('Saving was interrupted. Reopen the app with a good connection to finish.', 'Zapisywanie zostało przerwane. Otwórz aplikację ponownie przy dobrym połączeniu.')
          : `${t('Saving for offline use:', 'Zapisywanie do użytku offline:')} ${Math.round(off.progress * 100)}%`}</p>
      </Band>
      {!installed() && (
        <Band title={t('Install on your phone', 'Zainstaluj na telefonie')}>
          {pending && <div class="actions"><button class="btn main" type="button" onClick={() => pending?.prompt()}>{t('Install', 'Zainstaluj')}</button></div>}
          <p><b>iPhone:</b> {t('open this page in Safari, tap Share, then Add to Home Screen.', 'otwórz stronę w Safari, dotknij Udostępnij, a potem Do ekranu początkowego.')}</p>
          <p><b>Android:</b> {t('open the Chrome menu and tap Add to Home screen or Install app.', 'otwórz menu Chrome i dotknij Dodaj do ekranu głównego lub Zainstaluj aplikację.')}</p>
        </Band>
      )}
      <Band title={t('Privacy', 'Prywatność')}>
        <p>{t('No accounts and no tracking. Your location, plan, ticks and saved places stay on this phone unless you share the plan with a code. The camera image is never saved or sent. When online, the app asks Open-Meteo for the weather in fixed areas and Frankfurter for exchange rates.', 'Bez kont i śledzenia. Lokalizacja, plan, zaznaczenia i zapisane miejsca zostają na telefonie, chyba że sami przekażecie plan kodem. Obraz z aparatu nie jest zapisywany ani wysyłany. Po połączeniu aplikacja pyta Open-Meteo o pogodę dla stałych obszarów i Frankfurter o kursy walut.')}</p>
        <div class="actions"><button class="btn" type="button" onClick={() => confirm(t('Lock the itinerary on this phone? You will need the passphrase to open it again.', 'Zablokować plan na tym telefonie? Do ponownego otwarcia potrzebne będzie hasło.')) && onLock()}>{t('Lock itinerary', 'Zablokuj plan')}</button></div>
      </Band>
      <Band title={t('Sources', 'Źródła')}>
        <p>{t('Map and shops: OpenStreetMap contributors, Protomaps. Weather: Open-Meteo. Rates: Frankfurter. Tides: calculated from Ko Taphao Noi gauge readings (University of Hawaii Sea Level Center), usually within about 15 minutes. Not for navigation.', 'Mapa i sklepy: współtwórcy OpenStreetMap, Protomaps. Pogoda: Open-Meteo. Kursy: Frankfurter. Pływy: obliczone z odczytów stacji Ko Taphao Noi (University of Hawaii Sea Level Center), zwykle z dokładnością do ok. 15 minut. Nie służą do nawigacji.')}</p>
      </Band>
    </>
  )
}
