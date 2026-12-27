import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import encodeQR from 'qr'
import { useLang, type T } from '../lib/i18n.ts'
import type { Trip } from '../lib/trip.ts'
import { absorb, useShared } from '../lib/plan.ts'
import { decode, encode, merge, portable, same } from '../lib/sync.ts'
import { plural } from '../lib/time.ts'
import { Band, CopyButton, useAwake } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'

type Done = { added: number; removed: number; skipped: number; equal: boolean }

export function Sync({ trip }: { trip: Trip }) {
  const { t, lang } = useLang()
  const doc = useShared()
  const days = useMemo(() => trip.days.map((d) => d.date), [trip])
  const code = useMemo(() => encode(doc, days), [doc, days])
  const [scanning, setScanning] = useState(false)
  const [done, setDone] = useState<Done>()
  const [bad, setBad] = useState(false)
  const [text, setText] = useState('')
  useAwake()

  /** False when the text is not our code, so the camera keeps looking. */
  const take = (raw: string) => {
    const got = decode(raw, days)
    if (!got) return false
    const mine = portable(doc, days)
    const equal = !got.skipped && same(merge(mine, got.doc), got.doc)
    setDone({ ...absorb(got.doc), skipped: got.skipped, equal })
    setScanning(false)
    setBad(false)
    return true
  }
  const paste = (e: Event) => {
    e.preventDefault()
    if (take(text)) { setText(''); scrollTo(0, 0) } else setBad(true)
  }

  return (
    <>
      <a class="back" href="#/plan"><Icon name="back" size={20} />{t('Plan', 'Plan')}</a>
      <h1 class="page-title">{t('Sync phones', 'Synchronizuj telefony')}</h1>
      <p class="lead">{t('Joins the plan and stars from both phones. Works without internet.', 'Łączy plan i gwiazdki z obu telefonów. Działa bez internetu.')}</p>

      {done && (
        <div class="synced" role="status">
          <h2>{done.equal ? t('Both phones are the same', 'Oba telefony mają to samo') : t('Joined on this phone', 'Połączono na tym telefonie')}</h2>
          <p>{done.added || done.removed
            ? `${t('Added here:', 'Dodano tutaj:')} ${done.added}. ${t('Removed here:', 'Usunięto tutaj:')} ${done.removed}.`
            : t('Nothing new for this phone.', 'Na tym telefonie nic nie doszło.')}</p>
          {!done.equal && <p><b>{t('Now scan the code below with the other phone.', 'Teraz zeskanujcie poniższy kod drugim telefonem.')}</b></p>}
          {done.skipped > 0 && <p>{plural(done.skipped, lang, ['item was skipped', 'items were skipped'], ['pozycja została pominięta', 'pozycje zostały pominięte', 'pozycji zostało pominiętych'])}. {t('Update the app on both phones and try again.', 'Zaktualizujcie aplikację na obu telefonach i spróbujcie ponownie.')}</p>}
        </div>
      )}

      {scanning
        ? <Scanner onText={take} onClose={() => setScanning(false)} />
        : (
          <Band>
            <Code text={code} />
            <p>{t('On the other phone open Plan, Sync phones and tap Scan.', 'Na drugim telefonie otwórzcie Plan, Synchronizuj telefony i dotknijcie Skanuj.')}</p>
            <div class="actions"><button type="button" class="btn main" onClick={() => { setDone(undefined); setScanning(true) }}><Icon name="scan" size={20} />{t('Scan the other phone', 'Skanuj drugi telefon')}</button></div>
          </Band>
        )}

      <Band title={t('Not together?', 'Nie jesteście razem?')}>
        <p>{t('Copy the code, send it in a message and paste it on the other phone.', 'Skopiujcie kod, wyślijcie go w wiadomości i wklejcie na drugim telefonie.')}</p>
        <div class="actions">
          <CopyButton text={code} label={t('Copy code', 'Kopiuj kod')} />
          {'share' in navigator && <button type="button" class="btn" onClick={() => navigator.share({ text: code }).catch(() => undefined)}><Icon name="share" size={18} />{t('Send', 'Wyślij')}</button>}
        </div>
        <form class="paste" onSubmit={paste}>
          <label for="code">{t('Code from the other phone', 'Kod z drugiego telefonu')}</label>
          <textarea id="code" rows={3} value={text} autocomplete="off" autocapitalize="off" spellcheck={false} aria-invalid={bad} aria-describedby="code-note" onInput={(e) => { setText(e.currentTarget.value); setBad(false) }} />
          <p id="code-note" role="status">{bad && t('This is not a complete code. Copy the whole message, starting with YAO1.', 'To nie jest pełny kod. Skopiujcie całą wiadomość, od YAO1 do końca.')}</p>
          <button class="btn" disabled={!text.trim()}>{t('Join', 'Połącz')}</button>
        </form>
      </Band>
      <p class="quiet pad">{t('If you both changed the same tile, the later change stays. Ticks on the checklist are not shared.', 'Jeśli oboje zmienicie ten sam kafelek, zostaje późniejsza zmiana. Zaznaczenia na liście przygotowań nie są wspólne.')}</p>
    </>
  )
}

function Code({ text }: { text: string }) {
  const { t } = useLang()
  const svg = useMemo(() => {
    // Low correction keeps the squares large, and a screen has no scratches to correct.
    try { return encodeQR(text, 'svg', { ecc: 'low', border: 4 }) } catch { return null }
  }, [text])
  if (!svg) return <p class="notice">{t('The plan is too long for a QR code. Copy the code below instead.', 'Plan jest za długi na kod QR. Skopiujcie kod poniżej.')}</p>
  return <div class="qr" role="img" aria-label={t('QR code with your plan', 'Kod QR z Waszym planem')} dangerouslySetInnerHTML={{ __html: svg }} />
}

const PROBLEMS: Record<'denied' | 'none', T> = {
  denied: ['The app has no access to the camera. Allow it in the phone settings, or copy the code as text below.', 'Aplikacja nie ma dostępu do aparatu. Włączcie go w ustawieniach telefonu albo skopiujcie kod jako tekst poniżej.'],
  none: ['The camera could not start. Copy the code as text below instead.', 'Nie udało się uruchomić aparatu. Skopiujcie kod jako tekst poniżej.'],
}

function Scanner({ onText, onClose }: { onText: (s: string) => boolean; onClose: () => void }) {
  const { t, p } = useLang()
  const video = useRef<HTMLVideoElement>(null)
  const [problem, setProblem] = useState<keyof typeof PROBLEMS>()
  const [foreign, setForeign] = useState(false)
  const found = useRef(onText)
  found.current = onText

  useEffect(() => {
    let live = true
    let stop = () => {}
    const run = async () => {
      const { QRCamera, QRCanvas } = await import('qr/dom.js')
      if (!live) return
      // The library's own rearCamera() asks for the screen size in CSS pixels, too coarse for a full plan.
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } })
      stop = () => stream.getTracks().forEach((x) => x.stop())
      if (!live || !video.current) return stop()
      const camera = new QRCamera(video.current, stream)
      stop = () => camera.stop()
      const canvas = new QRCanvas()
      while (live) {
        // Full camera resolution: the default shrinks the picture to its size on screen.
        const hit = video.current && video.current.readyState >= 2 ? await camera.readFrame(canvas, true) : undefined
        if (live && typeof hit === 'string') {
          if (found.current(hit)) return
          setForeign(true)
        }
        await new Promise(requestAnimationFrame)
      }
    }
    run().catch((e) => { stop(); if (live) setProblem(e?.name === 'NotAllowedError' ? 'denied' : 'none') })
    return () => { live = false; stop() }
  }, [])

  return (
    <Band>
      {problem ? <p class="notice" role="alert">{p(PROBLEMS[problem])}</p> : (
        <>
          <div class="finder"><video ref={video} playsInline muted aria-label={t('Camera view', 'Podgląd z aparatu')} /></div>
          <p role="status">{foreign ? t('That is a different QR code. Use the one from Plan, Sync phones.', 'To inny kod QR. Potrzebny jest ten z Plan, Synchronizuj telefony.') : t('Fit the whole code from the other phone in the frame.', 'Ustawcie cały kod z drugiego telefonu w ramce.')}</p>
        </>
      )}
      <div class="actions"><button type="button" class="btn" onClick={onClose}>{t('Back to my code', 'Wróć do mojego kodu')}</button></div>
    </Band>
  )
}
