import { useEffect, useState } from 'preact/hooks'
import { LangContext, pick, type Lang, type T } from './lib/i18n.ts'
import { useStored } from './lib/store.ts'
import { mustInstall, Setup } from './views/setup.tsx'
import { lock, reopen, type Trip } from './lib/trip.ts'
import { useOffline } from './lib/offline.ts'
import { savePack } from './lib/pack.ts'
import { AREAS, type AreaId } from './data/places.ts'
import { Icon, type IconName } from './ui/icons.tsx'
import { Today } from './views/today.tsx'
import { Plan } from './views/plan.tsx'
import { Explore } from './views/explore.tsx'
import { KINDS, Nearby } from './views/nearby.tsx'
import { Guide } from './views/guide.tsx'
import { Sos } from './views/sos.tsx'
import { isoDay, now } from './lib/time.ts'

const TABS: { id: string; icon: IconName; name: T }[] = [
  { id: 'today', icon: 'today', name: ['Today', 'Dziś'] },
  { id: 'plan', icon: 'plan', name: ['Plan', 'Plan'] },
  { id: 'explore', icon: 'explore', name: ['Explore', 'Odkrywaj'] },
  { id: 'nearby', icon: 'nearby', name: ['Nearby', 'W pobliżu'] },
  { id: 'guide', icon: 'guide', name: ['Guide', 'Poradnik'] },
]
const route = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)

export function App() {
  const [lang, setLang] = useStored<Lang>('lang', 'pl')
  const [[view = '', sub, part], setRoute] = useState(route)
  const [trip, setTrip] = useState<Trip | null>()
  const [inBrowser, setInBrowser] = useStored('browser', false)
  const [welcome, setWelcome] = useState(false)
  const off = useOffline()
  const t = (en: string, pl: string) => pick([en, pl], lang)

  useEffect(() => {
    const go = () => { setRoute(route()); scrollTo(0, 0) }
    addEventListener('hashchange', go)
    void reopen().then(setTrip)
    return () => removeEventListener('hashchange', go)
  }, [])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => {
    if (!off.ready) return
    void savePack()
    const again = () => void savePack()
    addEventListener('online', again)
    return () => removeEventListener('online', again)
  }, [off.ready])

  const current = view === 'sos' || TABS.some((x) => x.id === view) ? view : 'today'
  const day = isoDay(now())
  const area = (sub && sub in AREAS ? sub : trip?.days.find((d) => d.date === day)?.area ?? 'noi') as AreaId

  const step = mustInstall(inBrowser) ? 1 : !trip ? 2 : welcome ? 3 : 0

  return (
    <LangContext.Provider value={lang}>
      <header class={`top ${current === 'today' && !step && trip ? 'over' : ''}`}>
        <div class="langs" role="group" aria-label={t('Language', 'Język')}>
          {(['pl', 'en'] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'pl' ? 'Polski' : 'English'}</button>)}
        </div>
        <a class="sos" href="#/sos" aria-current={current === 'sos' ? 'page' : undefined}>SOS</a>
      </header>
      {off.update && <button class="update" type="button" onClick={() => off.update?.postMessage('update')}>{t('A new version is ready. Tap to update.', 'Jest nowa wersja. Dotknij, aby zaktualizować.')}</button>}
      <main class={step ? 'first-run' : `view-${current}`}>
        {trip === undefined ? null
          // Emergency numbers never wait for the setup.
          : step && current === 'sos' ? <><a class="back" href="#/"><Icon name="back" size={20} />{t('Back', 'Wróć')}</a><Sos /></>
          : step || !trip ? <Setup step={(step || 2) as 1 | 2 | 3} trip={trip} onTrip={(x) => { setTrip(x); setWelcome(true) }} onBrowser={() => setInBrowser(true)} onDone={() => setWelcome(false)} />
          : current === 'plan' ? <Plan trip={trip} focus={sub} />
          : current === 'explore' ? <Explore key={sub === 'saved' ? sub : area} area={sub === 'saved' ? sub : area} trip={trip} />
          : current === 'nearby' ? <Nearby kind={sub && sub in KINDS ? sub : 'seven'} trip={trip} />
          : current === 'guide' ? <Guide page={sub} part={part} onLock={() => { void lock(); setTrip(null) }} />
          : current === 'sos' ? <Sos />
          : <Today trip={trip} />}
        {!step && current === 'today' && !off.ready && off.progress > 0 && <p class="quiet pad" role="status">{t('Saving for offline use:', 'Zapisywanie do użytku offline:')} {Math.round(off.progress * 100)}%</p>}
      </main>
      {!step && trip && <nav class="tabs" aria-label={t('Main', 'Główne')}>
        {TABS.map((x) => <a key={x.id} href={`#/${x.id}`} aria-current={current === x.id ? 'page' : undefined}><Icon name={x.icon} /><span>{pick(x.name, lang)}</span></a>)}
      </nav>}
    </LangContext.Provider>
  )
}
