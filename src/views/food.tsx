import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { useLang } from '../lib/i18n.ts'
import { useStored } from '../lib/store.ts'
import { useOffline } from '../lib/offline.ts'
import { savePack, usePack } from '../lib/pack.ts'
import { clearScan, startScan, useScan, type Line } from '../lib/scan.ts'
import { ALLERGENS, CATEGORIES, DISHES, HEAT, INGREDIENTS, type Allergen, type Category, type Dish, type Heat } from '../data/dishes.ts'
import { DIET_CARDS } from '../data/guide.ts'
import photos from '../data/dish-photos.json'
import { cardClip, dishClip, type Voice } from '../data/spoken.ts'
import { Band, Chips, SayBar, ShowCard, useAwake } from '../ui/bits.tsx'
import { Icon } from '../ui/icons.tsx'

type Photo = { file: string; by: string; license: string; url: string }
const PHOTOS = photos as Record<string, Photo[]>
const LETTERS = Object.keys(ALLERGENS) as Allergen[]
const TASTES = [['sweet', ['sweet', 'słodkie']], ['sour', ['sour', 'kwaśne']], ['salty', ['salty', 'słone']], ['rich', ['rich', 'tłuste, kremowe']]] as const
const useAvoid = () => useStored<Allergen[]>('avoid', [])

export function Food({ part }: { part?: string }) {
  const { t } = useLang()
  const back = part ? ['#/guide/food', t('All dishes', 'Wszystkie dania')] : ['#/guide', t('Guide', 'Poradnik')]
  return (
    <>
      <a class="back" href={back[0]}><Icon name="back" size={20} />{back[1]}</a>
      {part === 'scan' ? <Scanner /> : part === 'cards' ? <Cards /> : <Browse />}
    </>
  )
}

const Hot = ({ heat }: { heat: Heat }) => {
  const { p } = useLang()
  return <span class={`heat h${heat}`}>{heat > 0 && <span class="chillies" aria-hidden="true">{Array.from({ length: heat }, (_, i) => <Icon key={i} name="chilli" size={16} />)}</span>}{p(HEAT[heat])}</span>
}

const Picture = ({ dish }: { dish: Dish }) => {
  const shot = PHOTOS[dish.id]?.[0]
  return shot ? <img class="thumb" src={`./food/${shot.file}`} alt="" loading="lazy" decoding="async" width={88} height={88} /> : <span class="thumb blank" lang="th" aria-hidden="true">{dish.th}</span>
}

/** Says what the person avoids in this dish. Silence is never shown as safe. */
function Warning({ dish, avoid }: { dish: Dish; avoid: Allergen[] }) {
  const { t, p } = useLang()
  const names = (list: Allergen[]) => list.map((a) => p(ALLERGENS[a].name)).join('; ')
  const usual = dish.usual.filter((a) => avoid.includes(a)), maybe = dish.maybe.filter((a) => avoid.includes(a))
  return <>
    {usual.length > 0 && <span class="warn">{t('Usually contains', 'Zwykle zawiera')}: {names(usual)}</span>}
    {maybe.length > 0 && <span class="warn maybe">{t('May contain', 'Może zawierać')}: {names(maybe)}</span>}
  </>
}

function DishRow({ dish, avoid, onOpen, mark, children }: { dish: Dish; avoid: Allergen[]; onOpen: () => void; mark?: number; children?: ComponentChildren }) {
  const { p } = useLang()
  return (
    <li>
      <button type="button" class="dish" onClick={onOpen} data-id={dish.id}>
        <Picture dish={dish} />
        <span class="dish-text">
          <b>{mark && <i class="mark-no">{mark}</i>}{dish.name}</b>
          <span class="dish-th" lang="th">{dish.th}</span>
          {children}
          <span class="dish-tags"><Hot heat={dish.heat} /><span class="taste">{TASTES.filter(([k]) => dish.flavour[k] > 1).map(([, n]) => p(n)).join(', ')}</span></span>
          <Warning dish={dish} avoid={avoid} />
        </span>
      </button>
    </li>
  )
}

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l')
const SEARCH = new Map(DISHES.map((x) => [x.id, plain([x.name, x.say, x.th, ...x.also, ...x.text, ...x.ingredients.flatMap((i) => INGREDIENTS[i])].join(' '))]))

function Browse() {
  const { t, p } = useLang()
  const [cat, setCat] = useState<Category | 'all' | 'local'>('all')
  const [query, setQuery] = useState('')
  const [heat, setHeat] = useState<'0' | '1' | '2' | '3'>('3')
  const [avoid, setAvoid] = useAvoid()
  const [open, setOpen] = useState<Dish>()
  const words = plain(query).split(/\s+/).filter(Boolean)
  const fits = DISHES.filter((x) => (cat === 'all' || (cat === 'local' ? x.local : x.cat === cat)) && x.heat <= Number(heat) && words.every((s) => SEARCH.get(x.id)!.includes(s)))
  const list = fits.filter((x) => !x.usual.some((a) => avoid.includes(a)))
  const hidden = fits.length - list.length
  const filters = (heat !== '3' ? 1 : 0) + avoid.length
  const groups = (Object.keys(CATEGORIES) as Category[]).map((c) => ({ c, dishes: list.filter((x) => x.cat === c) })).filter((g) => g.dishes.length)
  return (
    <>
      <h1 class="page-title">{t('What to eat', 'Co zjeść')}</h1>
      <div class="food-top">
        <a class="btn main big" href="#/guide/food/scan"><Icon name="scan" />{t('Scan a menu', 'Zeskanuj menu')}</a>
        <a class="btn" href="#/guide/food/cards"><Icon name="card" />{t('Allergy cards in Thai', 'Karty alergii po tajsku')}</a>
        <input type="search" aria-label={t('Search dishes', 'Szukaj dań')} placeholder={t('Dish or ingredient', 'Danie lub składnik')} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
      </div>
      <Chips label={t('Category', 'Kategoria')} value={cat} onPick={setCat} options={[{ id: 'all', name: t('All', 'Wszystkie') }, { id: 'local', name: t('Southern', 'Z południa') }, ...(Object.keys(CATEGORIES) as Category[]).map((c) => ({ id: c, name: p(CATEGORIES[c]) }))]} />
      <details class="filters">
        <summary><Icon name="filter" size={20} />{t('Heat and allergens', 'Ostrość i alergeny')}{filters > 0 && <b> ({filters})</b>}</summary>
        <p class="filter-name" id="heat-max">{t('How hot at most', 'Jak ostre najwyżej')}</p>
        <div class="seg" role="group" aria-labelledby="heat-max">{(['0', '1', '2', '3'] as const).map((h) => <button key={h} type="button" aria-pressed={heat === h} onClick={() => setHeat(h)}>{h === '3' ? t('any', 'każde') : p(HEAT[Number(h)])}</button>)}</div>
        <p class="filter-name" id="avoid">{t('Hide dishes that usually contain', 'Ukryj dania, które zwykle zawierają')}</p>
        <div class="options" role="group" aria-labelledby="avoid">{LETTERS.map((a) => <button key={a} type="button" aria-pressed={avoid.includes(a)} onClick={() => setAvoid(avoid.includes(a) ? avoid.filter((x) => x !== a) : [...avoid, a])}>{p(ALLERGENS[a].name)}</button>)}</div>
        <p class="quiet">{t('The menu scanner marks these too. Recipes differ between kitchens, so with an allergy always show the Thai card.', 'Skaner menu też je oznacza. Przepisy różnią się między kuchniami, więc przy alergii zawsze pokażcie kartę po tajsku.')}</p>
      </details>
      {hidden > 0 && <p class="quiet pad" role="status">{t(`Hidden because of your allergens: ${hidden}. The rest may still contain traces.`, `Ukryte z powodu alergenów: ${hidden}. Pozostałe nadal mogą zawierać śladowe ilości.`)}</p>}
      {groups.map((g) => (
        <section key={g.c}>
          <h2 class="group">{p(CATEGORIES[g.c])}</h2>
          <ul class="dish-list">{g.dishes.map((x) => <DishRow key={x.id} dish={x} avoid={avoid} onOpen={() => setOpen(x)} />)}</ul>
        </section>
      ))}
      {!list.length && <p class="lead">{t('No dish fits. Try another word or allow more heat.', 'Nic nie pasuje. Spróbuj innego słowa albo dopuść ostrzejsze dania.')}</p>}
      {open && <Detail dish={open} avoid={avoid} onClose={() => setOpen(undefined)} />}
    </>
  )
}

function Detail({ dish, avoid, onClose, from }: { dish: Dish; avoid: Allergen[]; onClose: () => void; from?: Line }) {
  const { t, p, lang } = useLang()
  const ref = useRef<HTMLDialogElement>(null)
  const [show, setShow] = useState<{ th: string; text: string; clip: string }>()
  const [voice] = useStored<Voice>('voice', 'f')
  useEffect(() => { ref.current?.showModal() }, [])
  const shots = PHOTOS[dish.id] ?? []
  const extra = from?.extra.filter((x) => x.has).map((x) => x.has!) ?? []
  const cards = [...new Set([...dish.usual, ...dish.maybe, ...extra].filter((a) => avoid.includes(a)).map((a) => ALLERGENS[a]).flatMap((a) => ('card' in a ? [a.card] : [])))]
  const group = (title: string, list: Allergen[], cls: string) => list.length > 0 && <div><h3>{title}</h3><ul class={`allergens ${cls}`}>{list.map((a) => <li key={a} class={avoid.includes(a) ? 'mine' : undefined}>{p(ALLERGENS[a].name)}</li>)}</ul></div>
  return (
    <dialog class="picker dish-page" ref={ref} onClose={(e) => { if (e.target === ref.current) onClose() }}>
      <header><h2 tabIndex={-1} autofocus>{dish.name}</h2><button type="button" class="btn" onClick={() => ref.current?.close()}>{t('Close', 'Zamknij')}</button></header>
      {shots.length > 0 && <div class={`shots n${shots.length}`} tabIndex={shots.length > 1 ? 0 : undefined}>{shots.map((s, i) => <figure key={s.file}><img src={`./food/${s.file}`} alt={shots.length > 1 ? `${dish.name}, ${t('photo', 'zdjęcie')} ${i + 1}` : dish.name} width={640} height={480} /><figcaption>{t('Photo', 'Zdjęcie')}: <a href={s.url} target="_blank" rel="noreferrer">{s.by}</a>, {s.license}</figcaption></figure>)}</div>}
      <div class="dish-body">
        <p class="dish-names"><span lang="th">{dish.th}</span>{lang === 'pl' && <span class="quiet">{t('Say', 'Czytaj')}: {dish.say}</span>}</p>
        <SayBar clip={dishClip(dish.id)} />
        <p>{p(dish.text)}</p>
        {from && from.extra.length > 0 && <p><b>{t('On this menu with', 'W tym menu z dodatkiem')}:</b> {from.extra.map((x) => p(x.name)).join(', ')}</p>}
        <dl class="profile">
          <div class={`hot h${dish.heat}`}><dt>{t('Heat', 'Ostrość')}</dt><dd><Meter n={dish.heat} /><span>{p(HEAT[dish.heat])}</span></dd></div>
          {TASTES.map(([k, n]) => <div key={k}><dt>{p(n)}</dt><dd><Meter n={dish.flavour[k]} /><span>{p(([['none', 'brak'], ['a little', 'trochę'], ['clearly', 'wyraźnie'], ['very', 'bardzo']] as const)[dish.flavour[k]])}</span></dd></div>)}
        </dl>
        <h3>{t('Key ingredients', 'Główne składniki')}</h3>
        <p>{dish.ingredients.map((i) => p(INGREDIENTS[i])).join(', ')}</p>
        {group(t('Usually contains', 'Zwykle zawiera'), dish.usual, 'usual')}
        {group(t('May contain', 'Może zawierać'), dish.maybe, 'maybe')}
        <p class="quiet">{t('Typical recipe, not a guarantee. With an allergy, show the card and ask.', 'To typowy przepis, nie gwarancja. Przy alergii pokażcie kartę i zapytajcie.')} <a href="#/guide/food/cards">{t('All cards', 'Wszystkie karty')}</a></p>
        <div class="actions">
          <button type="button" class="btn main" onClick={() => setShow({ th: dish.th, text: dish.name, clip: dishClip(dish.id) })}><Icon name="card" />{t('Show to the waiter', 'Pokaż obsłudze')}</button>
          {cards.map((c) => <button key={c} type="button" class="btn" onClick={() => setShow({ th: DIET_CARDS[c].th, text: p(DIET_CARDS[c].title), clip: cardClip(DIET_CARDS[c], voice) })}>{p(DIET_CARDS[c].title)}</button>)}
        </div>
      </div>
      {show && <ShowCard thai={show.th} clip={show.clip} onClose={() => setShow(undefined)}><p>{show.text}</p></ShowCard>}
    </dialog>
  )
}

const Meter = ({ n }: { n: number }) => <span class="meter" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} class={i <= n ? 'on' : undefined} />)}</span>

function Cards() {
  const { t, p } = useLang()
  const [show, setShow] = useState<(typeof DIET_CARDS)[number]>()
  const [voice] = useStored<Voice>('voice', 'f')
  return (
    <>
      <h1 class="page-title">{t('Allergy cards', 'Karty alergii')}</h1>
      <p class="lead">{t('Tap a card and hand the phone to the staff.', 'Dotknij karty i podaj telefon obsłudze.')}</p>
      <Band><div class="actions first">{DIET_CARDS.map((c) => <button key={c.th} class="btn" type="button" onClick={() => setShow(c)}>{p(c.title)}</button>)}</div></Band>
      <p class="quiet pad">{t('Local “not spicy” can still sting. Fish sauce and shrimp paste are in most dishes.', 'Lokalne „nieostre” i tak potrafi piec. Sos rybny i pasta krewetkowa są w większości dań.')}</p>
      {show && <ShowCard thai={show.th} clip={cardClip(show, voice)} onClose={() => setShow(undefined)}><p>{p(show.title)}</p></ShowCard>}
    </>
  )
}

function Scanner() {
  const { t, p } = useLang()
  const scan = useScan(), pack = usePack(), off = useOffline()
  const [avoid] = useAvoid()
  const [open, setOpen] = useState<{ dish: Dish; line: Line }>()
  const saved = pack.ready || !navigator.serviceWorker?.controller
  // Without the saved scanner it still works online, straight from the server.
  const usable = saved || navigator.onLine
  const pick = (e: Event & { currentTarget: HTMLInputElement }) => {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (file) void startScan(file)
  }
  const found = useMemo(() => {
    const out: { dish: Dish; line: Line; sure: boolean }[] = []
    for (const line of scan?.lines ?? []) for (const h of line.hits) if (!out.some((x) => x.dish === h.dish && x.line.text === line.text)) out.push({ dish: h.dish, line, sure: h.sure })
    // One entry per dish: menus repeat names in Thai and English.
    return out.filter((x, i) => out.findIndex((y) => y.dish === x.dish) === i)
  }, [scan?.lines])
  const guesses = (scan?.lines ?? []).filter((x) => x.guess.length)
  const number = (d: Dish) => found.findIndex((x) => x.dish === d) + 1
  const busy = scan?.state === 'reading'
  const inputs = (again?: boolean) => (
    <div class={again ? 'actions' : 'scan-start'}>
      <label class="btn main big"><Icon name="camera" />{again ? t('New photo', 'Nowe zdjęcie') : t('Photograph the menu', 'Zrób zdjęcie menu')}<input type="file" accept="image/*" capture="environment" onChange={pick} disabled={!usable} /></label>
      <label class="btn"><Icon name="image" />{t('Choose a photo', 'Wybierz zdjęcie')}<input type="file" accept="image/*" onChange={pick} disabled={!usable} /></label>
    </div>
  )
  return (
    <>
      <h1 class="page-title">{t('Menu scanner', 'Skaner menu')}</h1>
      {!scan && <>
        <p class="lead">{t('Photograph a Thai menu. The phone finds the dishes it knows and tells you what they are.', 'Zrób zdjęcie tajskiego menu. Telefon znajdzie znane mu dania i powie, co to jest.')}</p>
        {inputs()}
        {!saved && <div class="pad" role="status">{pack.failed
          ? <><p>{t('Saving the scanner was interrupted. It works online for now.', 'Zapisywanie skanera zostało przerwane. Na razie działa tylko z internetem.')}</p><div class="actions"><button type="button" class="btn" onClick={() => void savePack()}>{t('Try again', 'Spróbuj ponownie')}</button></div></>
          : <p class="saving"><progress value={off.ready ? pack.progress : 0} max={1} />{t('Saving the scanner for offline use', 'Zapisywanie skanera do użytku offline')}</p>}</div>}
        <Band title={t('For a good result', 'Żeby dobrze odczytał')}>
          <p>{t('Take one page at a time, straight on, in good light. Printed menus read well. Handwriting and chalkboards often do not.', 'Jedna strona naraz, na wprost, przy dobrym świetle. Drukowane menu czyta dobrze, odręczne i kredowe tablice często słabo.')}</p>
          <p class="quiet">{t('Everything happens on this phone. The photo is not saved or sent.', 'Wszystko dzieje się na tym telefonie. Zdjęcie nie jest zapisywane ani wysyłane.')}</p>
        </Band>
      </>}
      {scan && <>
        {busy && <Awake />}
        <div class="stage" style={{ aspectRatio: scan.ratio }}>
          <img src={scan.photo} alt={t('Your menu photo', 'Zdjęcie menu')} />
          {scan.lines.filter((l) => l.hits.length || l.guess.length).map((l, i) => {
            const hit = l.hits[0], { x, y, w, h, angle } = l.box
            const place = { left: `${(x - w / 2) * 100}%`, top: `${(y - h / 2) * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, rotate: `${angle}rad` }
            return hit ? <button key={i} type="button" class={`found ${hit.sure ? '' : 'unsure'}`} style={place} onClick={() => setOpen({ dish: hit.dish, line: l })} aria-label={hit.dish.name}><i>{l.hits.map((z) => number(z.dish)).join('+')}</i></button> : <span key={i} class="found guess" style={place} />
          })}
        </div>
        <div class="pad scan-state" role="status">
          {busy && <p class="saving"><progress value={scan.total ? scan.read / scan.total : undefined} max={1} />{scan.total ? t(`Line ${Math.min(scan.read + 1, scan.total)} of ${scan.total}`, `Wiersz ${Math.min(scan.read + 1, scan.total)} z ${scan.total}`) : t('Looking for text', 'Szukam tekstu')}</p>}
          {scan.state === 'failed' && <p>{t('This photo could not be read. Try again with a JPEG or a new photo.', 'Nie udało się odczytać tego zdjęcia. Spróbuj z plikiem JPEG albo zrób nowe.')}</p>}
          {scan.state === 'done' && !found.length && <p>{guesses.length ? t('None of the listed dishes found, but some lines make sense:', 'Nie ma tu żadnego dania z listy, ale część wierszy da się zrozumieć:') : t('No dishes recognised. Move closer, one page at a time, without glare.', 'Nie rozpoznano żadnego dania. Podejdź bliżej, jedna strona naraz, bez odblasków.')}</p>}
          {scan.state === 'done' && found.length > 0 && <p>{t(`Dishes found: ${found.length}. Tap one for details.`, `Znalezione dania: ${found.length}. Dotknij, żeby zobaczyć szczegóły.`)}</p>}
        </div>
        {found.length > 0 && <ul class="dish-list">{found.map((x) => (
          <DishRow key={x.dish.id} dish={x.dish} avoid={avoid} mark={number(x.dish)} onOpen={() => setOpen(x)}>
            {!x.sure && <span class="unsure-note">{t('Not certain. Compare with the menu:', 'Niepewne. Porównaj z menu:')} <span lang="th">{x.line.text}</span></span>}
            {x.line.extra.length > 0 && <span>{t('with', 'dodatek')}: {x.line.extra.map((e) => p(e.name)).join(', ')}</span>}
            <Contains words={x.line.extra} avoid={avoid} />
          </DishRow>
        ))}</ul>}
        {guesses.length > 0 && <Band title={t('Other lines, guessed word by word', 'Inne wiersze, odgadnięte ze słów')}>
          <ul class="guesses">{guesses.map((l, i) => {
            return <li key={i}><b>{l.guess.map((x) => p(x.name)).join(' + ')}</b><span lang="th">{l.text}</span><Contains words={l.guess} avoid={avoid} /></li>
          })}</ul>
        </Band>}
        {!busy && <div class="pad">
          {inputs(true)}
          <p class="quiet after">{t('The scanner misses dishes and can mix them up. With an allergy, show the Thai card.', 'Skaner pomija część dań i może się pomylić. Przy alergii pokażcie kartę po tajsku.')} <a href="#/guide/food/cards">{t('Allergy cards', 'Karty alergii')}</a></p>
        </div>}
        {busy && <div class="pad"><button type="button" class="btn" onClick={clearScan}>{t('Stop', 'Przerwij')}</button></div>}
      </>}
      {open && <Detail dish={open.dish} from={open.line} avoid={avoid} onClose={() => setOpen(undefined)} />}
    </>
  )
}

function Contains({ words, avoid }: { words: Line['extra']; avoid: Allergen[] }) {
  const { t, p } = useLang()
  const bad = [...new Set(words.flatMap((x) => (x.has && avoid.includes(x.has) ? [x.has] : [])))]
  return bad.length ? <span class="warn">{t('Contains', 'Zawiera')}: {bad.map((a) => p(ALLERGENS[a].name)).join('; ')}</span> : null
}

const Awake = () => { useAwake(); return null }
