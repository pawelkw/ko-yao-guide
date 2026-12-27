import { useState } from 'preact/hooks'
import { useLang, type T } from '../lib/i18n.ts'
import { CHECKLIST, DIET_CARDS, DISHES, NUMBERS, PHRASES, TOPICS, type Phrase } from '../data/guide.ts'
import { Band, Chips, Folds, ShowCard } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'
import { useStored } from '../lib/store.ts'
import { useRates } from '../lib/online.ts'
import { shortDay } from '../lib/time.ts'
import { About } from './about.tsx'

const PAGES: { id: string; title: T; sub: T }[] = [
  { id: 'phrases', title: ['Thai phrases', 'Rozmówki tajskie'], sub: ['Read aloud or show on screen', 'Do przeczytania lub pokazania'] },
  { id: 'food', title: ['Food guide', 'Przewodnik po jedzeniu'], sub: ['Dishes, spice and allergy cards', 'Dania, ostrość i karty alergii'] },
  { id: 'money', title: ['Baht converter', 'Przelicznik batów'], sub: ['To złoty and euro', 'Na złote i euro'] },
  { id: 'checklist', title: ['Before you go', 'Przed wyjazdem'], sub: ['Documents, entry rules, packing', 'Dokumenty, wjazd, pakowanie'] },
  ...TOPICS.map((x) => ({ id: x.id, title: x.title, sub: [x.items.slice(0, 3).map((i) => i.h[0]).join(', '), x.items.slice(0, 3).map((i) => i.h[1]).join(', ')] as T })),
  { id: 'about', title: ['App and settings', 'Aplikacja i ustawienia'], sub: ['Install, offline status, sources', 'Instalacja, tryb offline, źródła'] },
]

export function Guide({ page, onLock }: { page?: string; onLock: () => void }) {
  const { t, p } = useLang()
  const topic = TOPICS.find((x) => x.id === page)
  const meta = PAGES.find((x) => x.id === page)
  if (!meta) {
    return (
      <>
        <h1 class="page-title">{t('Guide', 'Poradnik')}</h1>
        <p class="lead">{t('Start here if it is your first time in Thailand.', 'Zacznij tutaj, jeśli to twój pierwszy raz w Tajlandii.')}</p>
        <ul class="index">{PAGES.map((x) => <li key={x.id}><a href={`#/guide/${x.id}`}><b>{p(x.title)}</b><span>{p(x.sub)}</span></a></li>)}</ul>
      </>
    )
  }
  return (
    <>
      <a class="back" href="#/guide"><Icon name="back" size={20} />{t('Guide', 'Poradnik')}</a>
      <h1 class="page-title">{p(meta.title)}</h1>
      {page === 'phrases' && <Phrases />}
      {page === 'food' && <Food />}
      {page === 'money' && <Money />}
      {page === 'checklist' && <Checklist />}
      {page === 'about' && <About onLock={onLock} />}
      {topic && <Folds items={topic.items} />}
    </>
  )
}

function Phrases() {
  const { t, p, lang } = useLang()
  const [voice, setVoice] = useStored<'f' | 'm'>('voice', 'f')
  const [show, setShow] = useState<Phrase>()
  const [th, en, pl] = voice === 'f' ? ['ค่ะ', 'kha', 'kha'] : ['ครับ', 'khrap', 'khrap']
  const ask = voice === 'f' ? 'คะ' : 'ครับ'
  // Women use a different spelling and tone of the particle in questions.
  const thai = (x: Phrase) => x.th.replace('{k}', x.m[0].endsWith('?') ? ask : th)
  const say = (x: Phrase) => (lang === 'pl' ? x.pl.replace('{k}', pl) : x.en.replace('{k}', en))
  return (
    <>
      <p class="lead">{t('End sentences with a polite word: women say kha, men say khrap. Tap a phrase to show it large.', 'Zdania kończy się grzecznościowym słowem: kobiety mówią kha, mężczyźni khrap. Dotknij zwrotu, żeby pokazać go w powiększeniu.')}</p>
      <div class="bar"><Chips label={t('Who is speaking', 'Kto mówi')} value={voice} onPick={setVoice} options={[{ id: 'f', name: t('Woman speaking', 'Mówi kobieta') }, { id: 'm', name: t('Man speaking', 'Mówi mężczyzna') }]} /></div>
      {PHRASES.map((g) => (
        <Band key={g.title[0]} title={p(g.title)}>
          <ul class="phrases">{g.list.map((x) => <li key={x.th}><button type="button" onClick={() => setShow(x)}><span>{p(x.m)}</span><b>{say(x)}</b><span lang="th">{thai(x)}</span></button></li>)}</ul>
        </Band>
      ))}
      <Band title={t('Numbers', 'Liczby')}><ul class="numbers">{NUMBERS.map(([n, e, l]) => <li key={n}><b>{n}</b>{lang === 'pl' ? l : e}</li>)}</ul></Band>
      {show && <ShowCard thai={thai(show)} onClose={() => setShow(undefined)}><p><b>{say(show)}</b><br />{p(show.m)}</p></ShowCard>}
    </>
  )
}

function Food() {
  const { t, p } = useLang()
  const [show, setShow] = useState<(typeof DIET_CARDS)[number]>()
  const heat: T[] = [['not spicy', 'nieostre'], ['mild', 'łagodne'], ['spicy', 'ostre'], ['very spicy', 'bardzo ostre']]
  return (
    <>
      <Band title={t('Cards for the waiter', 'Karty dla kelnera')}>
        <p>{t('Tap a card and show the screen before ordering. With a severe allergy also carry your medicine, because kitchens share pans.', 'Dotknij karty i pokaż ekran przed zamówieniem. Przy silnej alergii miejcie też leki, bo w kuchniach używa się wspólnych patelni.')}</p>
        <div class="actions">{DIET_CARDS.map((c) => <button key={c.th} class="btn" type="button" onClick={() => setShow(c)}>{p(c.title)}</button>)}</div>
      </Band>
      {DISHES.map((g) => (
        <Band key={g.title[0]} title={p(g.title)}>
          <ul class="dishes">{g.list.map((d) => (
            <li key={d.name}><h3>{d.name} <span lang="th">{d.th}</span></h3><p>{p(d.text)}</p>{d.heat > 0 && <span class={`heat h${d.heat}`}>{p(heat[d.heat])}</span>}</li>
          ))}</ul>
        </Band>
      ))}
      <p class="quiet pad">{t('Local “not spicy” can still sting. Fish sauce and shrimp paste are in most dishes.', 'Lokalne „nieostre” i tak potrafi piec. Sos rybny i pasta krewetkowa są w większości dań.')}</p>
      {show && <ShowCard thai={show.th} onClose={() => setShow(undefined)}><p>{p(show.title)}</p></ShowCard>}
    </>
  )
}

function Money() {
  const { t, lang } = useLang()
  const rates = useRates()
  const [field, setField] = useState<{ unit: 'THB' | 'PLN' | 'EUR'; text: string }>({ unit: 'THB', text: '100' })
  const rate = { THB: 1, PLN: rates.PLN, EUR: rates.EUR }
  const n = Number(field.text.replace(',', '.').replace(/\s/g, ''))
  const thb = Number.isFinite(n) ? n / rate[field.unit] : 0
  const names = { THB: t('Thai baht', 'Bat tajski'), PLN: t('Polish złoty', 'Złoty'), EUR: 'Euro' }
  const show = (u: 'THB' | 'PLN' | 'EUR') => (u === field.unit ? field.text : (thb * rate[u]).toFixed(u === 'THB' ? 0 : 2).replace('.', lang === 'pl' ? ',' : '.'))
  return (
    <Band>
      <div class="money">
        {(['THB', 'PLN', 'EUR'] as const).map((u) => (
          <label key={u}>{names[u]}<input inputMode="decimal" value={show(u)} onFocus={(e) => e.currentTarget.select()} onInput={(e) => setField({ unit: u, text: e.currentTarget.value })} /></label>
        ))}
      </div>
      <table class="rates"><tbody>{[20, 50, 100, 300, 500, 1000].map((b) => <tr key={b}><th scope="row">{b} ฿</th><td>{(b * rates.PLN).toFixed(2).replace('.', lang === 'pl' ? ',' : '.')} zł</td><td>{(b * rates.EUR).toFixed(2).replace('.', lang === 'pl' ? ',' : '.')} €</td></tr>)}</tbody></table>
      <p class="quiet">{t(`Reference rate from ${shortDay(rates.date, lang)}. It refreshes when you are online. Cards and exchange offices give a little less.`, `Kurs referencyjny z ${shortDay(rates.date, lang)}. Odświeża się po połączeniu z internetem. Karty i kantory dają nieco mniej.`)}</p>
    </Band>
  )
}

function Checklist() {
  const { t, p } = useLang()
  const [done, setDone] = useStored<Record<string, boolean>>('checks', {})
  return (
    <>
      <p class="lead">{t('Ticks are saved on this phone only.', 'Zaznaczenia zapisują się tylko na tym telefonie.')}</p>
      {CHECKLIST.map((g) => (
        <Band key={g.title[0]} title={p(g.title)}>
          <ul class="checks">{g.list.map((c) => (
            <li key={c.id}>
              <label><input type="checkbox" checked={!!done[c.id]} onChange={(e) => setDone({ ...done, [c.id]: e.currentTarget.checked })} /><span>{p(c.text)}{c.hint && <small>{p(c.hint)}</small>}</span></label>
              {c.link && <a href={c.link} target="_blank" rel="noreferrer">{new URL(c.link).host}</a>}
            </li>
          ))}</ul>
        </Band>
      ))}
      <p class="quiet pad">{t('Entry rules checked on 27 December 2026. Confirm on gov.pl shortly before departure.', 'Zasady wjazdu sprawdzone 27 grudnia 2026 r. Tuż przed wylotem potwierdźcie je na gov.pl.')}</p>
    </>
  )
}
