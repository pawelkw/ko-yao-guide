import { useState } from 'preact/hooks'
import { useLang } from '../lib/i18n.ts'
import { unlock, type Trip } from '../lib/trip.ts'
import { Band } from '../ui/bits.tsx'

export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function Unlock({ onTrip, onLater }: { onTrip: (t: Trip) => void; onLater?: () => void }) {
  const { t } = useLang()
  const [state, set] = useState<'idle' | 'busy' | 'wrong' | 'failed'>('idle')
  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    const phrase = String(new FormData(e.currentTarget as HTMLFormElement).get('phrase') ?? '')
    if (!phrase.trim()) return
    set('busy')
    try {
      const trip = await unlock(phrase)
      if (trip) onTrip(trip)
      else set('wrong')
    } catch { set('failed') }
  }
  return (
    <Band title={t('Unlock your trip', 'Odblokuj swoją podróż')}>
      <p>{t('Flights, stays, transfers and the list of places are encrypted. Type the passphrase you were given. You only do this once on each phone.', 'Loty, noclegi, przejazdy i lista miejsc są zaszyfrowane. Wpisz otrzymane hasło. Robisz to tylko raz na każdym telefonie.')}</p>
      {isIos() && !installed() && <p class="notice">{t('On iPhone, add the app to the Home Screen first and unlock it there. Safari and the installed app do not share data.', 'Na iPhonie najpierw dodaj aplikację do ekranu początkowego i odblokuj ją tam. Safari i zainstalowana aplikacja nie dzielą danych.')}</p>}
      <form class="unlock" onSubmit={submit}>
        <label for="phrase">{t('Passphrase', 'Hasło')}</label>
        <input id="phrase" name="phrase" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck={false} enterkeyhint="go" aria-invalid={state === 'wrong'} aria-describedby="phrase-msg" />
        <p id="phrase-msg" role="status">
          {state === 'busy' && t('Unlocking. This can take a few seconds.', 'Odblokowywanie. To może potrwać kilka sekund.')}
          {state === 'wrong' && t('That passphrase does not match. Check the spelling of each word.', 'Hasło się nie zgadza. Sprawdź pisownię każdego słowa.')}
          {state === 'failed' && t('The itinerary could not be loaded. Connect to the internet and try again.', 'Nie udało się wczytać planu. Połącz się z internetem i spróbuj ponownie.')}
        </p>
        <div class="actions">
          <button class="btn main" type="submit" disabled={state === 'busy'}>{t('Unlock', 'Odblokuj')}</button>
          {onLater && <button class="btn" type="button" onClick={onLater}>{t('Not now', 'Nie teraz')}</button>}
        </div>
      </form>
    </Band>
  )
}
