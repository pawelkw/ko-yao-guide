import { useEffect, useState } from 'preact/hooks'
import { device, installed } from './install.ts'

type State = { ready: boolean; progress: number; update?: ServiceWorker; failed?: boolean }
let state: State = { ready: false, progress: 0 }
const listeners = new Set<(s: State) => void>()
const put = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l(state)) }

export async function startOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const hadController = !!navigator.serviceWorker.controller
  // The app installed on an iPhone keeps its own copy, so a download in Safari would be wasted.
  if (device === 'ios' && !installed() && !hadController) return
  if (hadController) put({ ready: true, progress: 1 })
  navigator.serviceWorker.addEventListener('message', ({ data }) => {
    if (data.type === 'progress' && !hadController) put({ progress: data.value })
    if (data.type === 'ready') put({ ready: true, progress: 1 })
  })
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // The first install takes control quietly. Later ones swap files, so the page has to restart.
    if (hadController && !reloading) { reloading = true; location.reload() }
  })
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    const watch = (w: ServiceWorker | null) => {
      if (!w) return
      const check = () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) put({ update: w })
        if (w.state === 'redundant' && !state.ready) put({ failed: true })
      }
      w.addEventListener('statechange', check)
      check()
    }
    watch(reg.waiting ?? reg.installing)
    reg.addEventListener('updatefound', () => watch(reg.installing))
    window.addEventListener('online', () => void reg.update().catch(() => undefined))
  } catch { put({ failed: !hadController }) }
  void navigator.storage?.persist?.()
}

export function useOffline() {
  const [s, set] = useState(state)
  useEffect(() => { listeners.add(set); set(state); return () => { listeners.delete(set) } }, [])
  return s
}
