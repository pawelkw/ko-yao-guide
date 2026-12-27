import { useEffect, useState } from 'preact/hooks'

type InstallEvent = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
type State = { ask?: () => Promise<unknown>; done: boolean }

export const installed = () => ['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches) || (navigator as { standalone?: boolean }).standalone === true

const ua = navigator.userAgent
// iPadOS presents itself as a Mac.
export const device: 'ios' | 'android' | 'computer' = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'computer'
/** Browsers built into chat apps cannot install anything. */
export const insideApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|; wv\)/.test(ua)

let state: State = { done: false }
const heard = new Set<(s: State) => void>()
const put = (s: State) => { state = s; heard.forEach((f) => f(s)) }
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  let asked = false
  const mine: State = {
    done: false,
    ask: async () => {
      // An event can be used for one prompt only.
      if (asked) return
      asked = true
      const accepted = await (e as InstallEvent).prompt().then((x) => x.outcome === 'accepted', () => false)
      if (!accepted && state === mine) put({ done: false })
    },
  }
  put(mine)
})
window.addEventListener('appinstalled', () => put({ done: true }))

export function useInstall() {
  const [s, set] = useState(state)
  useEffect(() => { heard.add(set); set(state); return () => { heard.delete(set) } }, [])
  return s
}
