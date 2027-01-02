import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { useLang, type T } from '../lib/i18n.ts'
import { hush, speak, useSaying } from '../lib/voice.ts'
import { Icon } from './icons.tsx'

export const Band = ({ title, children, action }: { title?: string; children: ComponentChildren; action?: ComponentChildren }) => (
  <section class="band">
    {title && <header class="band-head"><h2>{title}</h2>{action}</header>}
    {children}
  </section>
)

export const Chips = <K extends string>({ options, value, onPick, label }: { options: { id: K; name: string }[]; value: K; onPick: (k: K) => void; label: string }) => (
  <div class="chips" role="group" aria-label={label}>
    {options.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onPick(o.id)}>{o.name}</button>)}
  </div>
)

export const Folds = ({ items }: { items: { h: T; b: T }[] }) => {
  const { p } = useLang()
  return <div class="folds">{items.map((i) => <details key={i.h[0]}><summary>{p(i.h)}</summary><p>{p(i.b)}</p></details>)}</div>
}

/** Keeps the screen on while the caller is shown. */
export function useAwake() {
  useEffect(() => {
    let sentinel: WakeLockSentinel | undefined
    let open = true
    const hold = () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      navigator.wakeLock.request('screen').then((s) => { if (open) sentinel = s; else void s.release() }, () => undefined)
    }
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => { open = false; document.removeEventListener('visibilitychange', hold); void sentinel?.release() }
  }, [])
}

/** Plays the Thai aloud, at normal speed or slowly. */
export function SayBar({ clip, own }: { clip: string; own?: string }) {
  const { t } = useLang()
  const now = useSaying()
  useEffect(() => hush, [clip])
  const mine = now?.clip === clip ? now : undefined
  const button = (slow: boolean, label: string) => {
    const on = mine && !mine.failed && mine.slow === slow
    return <button type="button" class="btn" onClick={() => void speak(clip, slow, own)}><Icon name={on ? 'stop' : 'sound'} size={20} />{on ? t('Stop', 'Zatrzymaj') : label}</button>
  }
  return (
    <>
      <div class="actions say">{button(false, t('Listen', 'Posłuchaj'))}{button(true, t('Slowly', 'Wolniej'))}</div>
      {mine?.failed && <p role="status">{t('Could not play the recording.', 'Nie udało się odtworzyć nagrania.')}</p>}
    </>
  )
}

/** Full-screen text to hand to a driver or waiter. Keeps the screen awake while open. */
export function ShowCard({ thai, clip, own, children, onClose }: { thai: string; clip?: string; own?: string; children?: ComponentChildren; onClose: () => void }) {
  const { t } = useLang()
  const ref = useRef<HTMLDialogElement>(null)
  useAwake()
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog class="show" ref={ref} onClose={onClose}>
      <button class="show-close" type="button" onClick={() => ref.current?.close()} aria-label={t('Close', 'Zamknij')}><Icon name="close" size={28} /></button>
      <p class="show-thai" lang="th">{thai}</p>
      {clip && <SayBar clip={clip} own={own} />}
      {children && <div class="show-rest">{children}</div>}
    </dialog>
  )
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const { t } = useLang()
  const [done, set] = useState(false)
  const run = async () => {
    try {
      await navigator.clipboard.writeText(text)
      set(true)
      setTimeout(() => set(false), 2000)
    } catch { set(false) }
  }
  return <button type="button" class="btn" onClick={run}>{done ? t('Copied', 'Skopiowano') : label}</button>
}
