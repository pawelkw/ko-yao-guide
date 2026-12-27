import { useLang } from '../lib/i18n.ts'
import { EMBASSY, FIRST_AID, MEDICAL, URGENT, type Contact } from '../data/guide.ts'
import { Band, Folds, CopyButton } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'
import { directions, distance, km, phone, usePosition } from '../lib/geo.ts'
import { useState } from 'preact/hooks'

const Call = ({ c }: { c: Contact }) => {
  const { p } = useLang()
  return <a class="call" href={`tel:${c.tel}`}><Icon name="phone" /><span><b>{p(c.name)}</b>{c.note && <small>{p(c.note)}</small>}</span><span class="tel">{phone(c.tel)}</span></a>
}

export function Sos() {
  const { t, lang } = useLang()
  const [find, setFind] = useState(false)
  const me = usePosition(find)
  const medical = me.state === 'ok' ? [...MEDICAL].sort((a, b) => km(me, a) - km(me, b)) : MEDICAL
  const coords = me.state === 'ok' ? `${me.lat.toFixed(5)}, ${me.lon.toFixed(5)}` : ''
  return (
    <>
      <h1 class="page-title">{t('Emergency', 'Nagłe sytuacje')}</h1>
      <Band>{URGENT.map((c) => <Call key={c.tel} c={c} />)}</Band>
      <Band title={t('Where am I?', 'Gdzie jestem?')}>
        {coords
          ? <><p class="coords">{coords}</p><p>{t(`Accurate to about ${Math.round((me as { accuracy: number }).accuracy)} m. Read it out or send it.`, `Dokładność ok. ${Math.round((me as { accuracy: number }).accuracy)} m. Podaj przez telefon albo wyślij.`)}</p><div class="actions"><CopyButton text={`https://www.google.com/maps?q=${coords.replace(' ', '')}`} label={t('Copy map link', 'Kopiuj link do mapy')} /></div></>
          : <><p>{me.state === 'denied' ? t('Location is blocked for this app. Allow it in the phone settings.', 'Lokalizacja jest zablokowana dla tej aplikacji. Włącz ją w ustawieniach telefonu.') : me.state === 'failed' ? t('No position yet. Go outside and wait a moment.', 'Brak pozycji. Wyjdź na zewnątrz i chwilę poczekaj.') : t('Shows your coordinates, also without internet.', 'Pokazuje współrzędne, także bez internetu.')}</p><div class="actions"><button class="btn main" type="button" onClick={() => setFind(true)} disabled={me.state === 'waiting'}>{me.state === 'waiting' ? t('Finding', 'Szukam') : t('Show my position', 'Pokaż moją pozycję')}</button></div></>}
      </Band>
      <Band title={t('Hospitals and clinics', 'Szpitale i przychodnie')}>
        {medical.map((c) => <div class="med" key={c.tel}><Call c={c} /><a class="btn" href={directions(c)} target="_blank" rel="noreferrer"><Icon name="route" size={18} />{t('Directions', 'Prowadź')}{me.state === 'ok' ? `, ${distance(km(me, c), lang)}` : ''}</a></div>)}
      </Band>
      <Band title={t('First aid', 'Pierwsza pomoc')}><Folds items={FIRST_AID} /></Band>
      <Band title={t('Polish consular help', 'Pomoc konsularna')}>{EMBASSY.map((c) => <Call key={c.tel} c={c} />)}</Band>
      <p class="quiet pad">{t('Also save your insurer’s 24-hour number in your phone contacts.', 'Zapiszcie też w kontaktach całodobowy numer ubezpieczyciela.')}</p>
    </>
  )
}
