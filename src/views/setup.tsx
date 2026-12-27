import type { ComponentChildren } from 'preact'
import { useEffect, useMemo } from 'preact/hooks'
import encodeQR from 'qr'
import { useLang } from '../lib/i18n.ts'
import { device, insideApp, installed, useInstall } from '../lib/install.ts'
import { useOffline } from '../lib/offline.ts'
import { useShared } from '../lib/plan.ts'
import { encode } from '../lib/sync.ts'
import type { Trip } from '../lib/trip.ts'
import { CopyButton } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'
import { Unlock } from './unlock.tsx'

const address = () => location.origin + location.pathname

export function Setup({ step, trip, onTrip, onBrowser, onDone }: { step: 1 | 2 | 3; trip: Trip | null; onTrip: (t: Trip) => void; onBrowser: () => void; onDone: () => void }) {
  const { t } = useLang()
  useEffect(() => { scrollTo(0, 0) }, [step])
  return (
    <div class="setup">
      <p class="step">{t(`Step ${step} of 3`, `Krok ${step} z 3`)}</p>
      <div class="sash" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} class={n <= step ? 'on' : ''} />)}</div>
      {step === 1 && <Install trip={trip} onBrowser={onBrowser} />}
      {step === 2 && <Unlock onTrip={onTrip} />}
      {step === 3 && <Ready onDone={onDone} />}
    </div>
  )
}

function Install({ trip, onBrowser }: { trip: Trip | null; onBrowser: () => void }) {
  const { t } = useLang()
  const { ask, done } = useInstall()

  if (device === 'computer') return <Computer onBrowser={onBrowser} ask={ask} />
  if (done) return (
    <>
      {/* Chrome reports the installation when it starts, up to a minute or two before the icon exists. */}
      <h1>{t('The app is being installed', 'Aplikacja się instaluje')}</h1>
      <p>{t('This can take a minute or two. If the phone asks, tap', 'To może potrwać minutę lub dwie. Jeśli telefon zapyta, dotknij')} <Key>{t('Add to home screen', 'Dodaj do ekranu głównego')}</Key>.</p>
      <p>{t('When the icon appears, open Ko Yao from the home screen. You will type the passphrase there.', 'Gdy pojawi się ikona, otwórz Ko Yao z ekranu głównego. Tam wpiszesz hasło.')}</p>
    </>
  )
  return (
    <>
      <h1>{t('Add the app to your phone', 'Dodaj aplikację do telefonu')}</h1>
      <p>{t('It then works without internet, also on the boat and in flight mode.', 'Dzięki temu działa bez internetu, także na łodzi i w trybie samolotowym.')}</p>
      {trip && device === 'ios' && <Carry trip={trip} />}
      {insideApp ? <Elsewhere /> : device === 'ios' ? (
        <>
          <ol class="howto">
            <li><p>{t('Tap', 'Dotknij')} <Key><Icon name="menu" size={20} /></Key> {t('or', 'lub')} <Key><Icon name="more" size={20} /></Key> {t('next to the address, then', 'obok adresu strony, a potem')} <Key><Icon name="share" size={20} /> {t('Share', 'Udostępnij')}</Key>.</p><small>{t('If you already see the Share icon in the Safari bar, tap it straight away.', 'Jeśli ikonę Udostępnij widać od razu na pasku Safari, dotknij jej.')}</small></li>
            <li><p>{t('Expand the list with', 'Rozwiń listę strzałką')} <Key><Icon name="down" size={20} /></Key> {t('or scroll down, then choose', 'albo przewiń w dół i wybierz')} <Key><Icon name="addbox" size={20} /> {t('Add to Home Screen', 'Do ekranu głównego')}</Key>.</p></li>
            <li><p>{t('Leave', 'Zostaw włączone')} <b>{t('Open as Web App', 'Otwórz jako aplikację www')}</b>{t(' on and tap', ' i dotknij')} <Key>{t('Add', 'Dodaj')}</Key>.</p></li>
            <li><p>{t('Close Safari and open', 'Zamknij Safari i otwórz')} <b>Ko Yao</b> {t('from the Home Screen. You will type the passphrase there.', 'z ekranu głównego. Tam wpiszesz hasło.')}</p></li>
          </ol>
          <Stuck name="Safari" />
        </>
      ) : ask ? (
        <>
          <div class="actions"><button type="button" class="btn main big" onClick={() => void ask()}><Icon name="addbox" size={22} />{t('Install the app', 'Zainstaluj aplikację')}</button></div>
          <p>{t('Then open Ko Yao from the home screen. You will type the passphrase there.', 'Potem otwórz Ko Yao z ekranu głównego. Tam wpiszesz hasło.')}</p>
        </>
      ) : (
        <>
          <ol class="howto">
            <li><p>{t('Open the Chrome menu', 'Otwórz menu Chrome')} <Key><Icon name="dots" size={20} /></Key> {t('next to the address.', 'obok adresu strony.')}</p></li>
            <li><p>{t('Choose', 'Wybierz')} <Key>{t('Add to Home screen', 'Dodaj do ekranu głównego')}</Key> {t('or', 'lub')} <Key>{t('Install and create shortcut', 'Zainstaluj i utwórz skrót')}</Key>, {t('then', 'a potem')} <Key>{t('Install', 'Zainstaluj')}</Key>.</p></li>
            <li><p>{t('Open', 'Otwórz')} <b>Ko Yao</b> {t('from the home screen. You will type the passphrase there.', 'z ekranu głównego. Tam wpiszesz hasło.')}</p></li>
          </ol>
          <Stuck name="Chrome" />
        </>
      )}
    </>
  )
}

const Key = ({ children }: { children: ComponentChildren }) => <span class="key">{children}</span>

function Stuck({ name }: { name: string }) {
  const { t } = useLang()
  return (
    <div class="aside">
      <p><b>{t('Already have the icon?', 'Masz już ikonę?')}</b> {t('Open Ko Yao from the home screen.', 'Otwórz Ko Yao z ekranu głównego.')}</p>
      <p><b>{t('Cannot find this option?', 'Nie widzisz tej opcji?')}</b> {t(`Copy the address and open it in ${name}.`, `Skopiuj adres i otwórz go w ${name}.`)}</p>
      <CopyButton text={address()} label={t('Copy address', 'Kopiuj adres')} />
    </div>
  )
}

function Elsewhere() {
  const { t } = useLang()
  const name = device === 'ios' ? 'Safari' : 'Chrome'
  return (
    <div class="aside">
      <p>{t(`This window belongs to another app and cannot install anything. Copy the address and open it in ${name}.`, `To okno należy do innej aplikacji i nie pozwala nic zainstalować. Skopiuj adres i otwórz go w ${name}.`)}</p>
      <CopyButton text={address()} label={t('Copy address', 'Kopiuj adres')} />
    </div>
  )
}

/** The installed app on an iPhone starts empty, so a plan made in Safari has to be taken along. */
function Carry({ trip }: { trip: Trip }) {
  const { t } = useLang()
  const doc = useShared()
  const code = useMemo(() => encode(doc, trip.days.map((d) => d.date)), [doc, trip])
  if (!Object.values(doc).some((c) => c.on)) return null
  return (
    <div class="aside">
      <p><b>{t('You have a plan in this browser.', 'W tej przeglądarce masz już plan.')}</b> {t('Copy it now. In the installed app paste it in Plan, Sync phones.', 'Skopiuj go teraz, a w zainstalowanej aplikacji wklej w Plan, Synchronizuj telefony.')}</p>
      <CopyButton text={code} label={t('Copy plan', 'Kopiuj plan')} />
    </div>
  )
}

function Computer({ ask, onBrowser }: { ask?: () => Promise<unknown>; onBrowser: () => void }) {
  const { t } = useLang()
  const svg = useMemo(() => encodeQR(address(), 'svg', { ecc: 'medium', border: 4 }), [])
  return (
    <>
      <h1>{t('Open this on your phone', 'Otwórz to na telefonie')}</h1>
      <p>{t('Scan the code with the phone camera. The phone will show how to install the app.', 'Zeskanuj kod aparatem telefonu. Telefon pokaże, jak zainstalować aplikację.')}</p>
      <div class="qr" role="img" aria-label={t('QR code with the address of this app', 'Kod QR z adresem aplikacji')} dangerouslySetInnerHTML={{ __html: svg }} />
      <div class="actions">
        {ask && <button type="button" class="btn" onClick={() => void ask()}>{t('Install on this computer', 'Zainstaluj na komputerze')}</button>}
        <button type="button" class="btn" onClick={onBrowser}>{t('Continue in the browser', 'Kontynuuj w przeglądarce')}</button>
      </div>
    </>
  )
}

function Ready({ onDone }: { onDone: () => void }) {
  const { t } = useLang()
  const off = useOffline()
  const percent = Math.round(off.progress * 100)
  return (
    <>
      <h1>{off.ready ? t('Ready, also offline', 'Gotowe, także offline') : t('Saving the map and guide', 'Zapisuję mapę i przewodnik')}</h1>
      <p role="status">{off.ready ? t('Everything is on the phone. The app works without internet from now on.', 'Wszystko jest w telefonie. Od teraz aplikacja działa bez internetu.')
        : off.failed ? t('Saving was interrupted. Reopen the app with a good connection to finish.', 'Zapisywanie zostało przerwane. Otwórz aplikację ponownie przy dobrym połączeniu.')
        : t('Stay online and keep the app open until this finishes.', 'Nie wyłączaj internetu ani aplikacji, dopóki to się nie skończy.')}</p>
      {!off.ready && !off.failed && <div class="saving"><progress max={100} value={percent} aria-label={t('Saved', 'Zapisano')} /> {percent}%</div>}
      <div class="actions"><button type="button" class={`btn big ${off.ready ? 'main' : ''}`} onClick={onDone}>{off.ready ? t('Start', 'Zaczynamy') : t('Start without waiting', 'Zacznij bez czekania')}</button></div>
      <p class="quiet">{t('Does the other phone already have a plan? Copy it with a QR code:', 'Na drugim telefonie jest już plan? Przenieś go kodem QR:')} <a href="#/plan/sync" onClick={onDone}>{t('Sync phones', 'Synchronizuj telefony')}</a></p>
    </>
  )
}

export const mustInstall = (inBrowser: boolean) => !installed() && !(device === 'computer' && inBrowser)
