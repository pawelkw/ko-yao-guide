import { useState } from 'preact/hooks'
import { useLang } from '../lib/i18n.ts'
import type { Stay } from '../lib/trip.ts'
import { directions, phone } from '../lib/geo.ts'
import { Icon } from './icons.tsx'
import { CopyButton, ShowCard } from './bits.tsx'

export function StayActions({ stay }: { stay: Stay }) {
  const { t } = useLang()
  const [show, setShow] = useState(false)
  const share = () => navigator.share({ title: stay.name, text: `${stay.name}\n${stay.addr}`, url: directions(stay) }).catch(() => undefined)
  return (
    <>
      <div class="actions">
        <a class="btn main" href={directions(stay)} target="_blank" rel="noreferrer"><Icon name="route" size={18} />{t('Take me there', 'Prowadź')}</a>
        <button class="btn" type="button" onClick={() => setShow(true)}><Icon name="card" size={18} />{t('Show to driver', 'Pokaż kierowcy')}</button>
        {stay.phone && <a class="btn" href={`tel:${stay.phone}`}><Icon name="phone" size={18} />{t('Call', 'Zadzwoń')}</a>}
        {'share' in navigator ? <button class="btn" type="button" onClick={share}><Icon name="share" size={18} />{t('Share', 'Udostępnij')}</button> : <CopyButton text={`${stay.name}, ${stay.addr}`} label={t('Copy address', 'Kopiuj adres')} />}
      </div>
      {show && (
        <ShowCard thai={`ช่วยพาไปที่นี่หน่อย\n${stay.th}\n${stay.addrTh.replace(' อ.', '\nอ.')}`} clip={stay.audio && `stay/${stay.id}`} own={stay.audio} onClose={() => setShow(false)}>
          <p>{stay.name}<br />{stay.addr}</p>
          {stay.phone && <p><a href={`tel:${stay.phone}`}>{phone(stay.phone)}</a></p>}
          <p class="quiet">{t('The Thai text says: Please take me here.', 'Tajski tekst znaczy: Proszę mnie tu zawieźć.')}</p>
        </ShowCard>
      )}
    </>
  )
}
