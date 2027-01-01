import { useEffect, useState } from 'preact/hooks'

type State = { ready: boolean; progress: number; failed?: boolean }
type File = { url: string; key: string; size: number }
let state: State = { ready: false, progress: 0 }
const listeners = new Set<(s: State) => void>()
const put = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l(state)) }

const files = () => new Promise<File[]>((resolve) => {
  const heard = ({ data }: MessageEvent) => {
    if (data.type !== 'pack') return
    navigator.serviceWorker.removeEventListener('message', heard)
    resolve(data.files)
  }
  navigator.serviceWorker.addEventListener('message', heard)
  navigator.serviceWorker.controller?.postMessage('pack')
})

let running = false
/** Saves the menu scanner for offline use. Runs in the page, because phones stop long downloads in a service worker. */
export async function savePack() {
  if (running || state.ready || !('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return
  running = true
  put({ failed: false })
  try {
    const list = await files(), cache = await caches.open('files')
    const total = list.reduce((n, f) => n + f.size, 0)
    let done = 0
    for (const f of list) {
      if (!(await cache.match(f.key))) {
        const res = await fetch(f.url, { cache: 'no-cache' })
        if (!res.ok || !res.body) throw new Error(`${f.url}: ${res.status}`)
        let got = 0
        const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(chunk, out) { got += chunk.length; put({ progress: (done + got) / total }); out.enqueue(chunk) } })
        await cache.put(f.key, new Response(res.body.pipeThrough(count), { headers: { 'content-type': res.headers.get('content-type') ?? '' } }))
      }
      done += f.size
      put({ progress: done / total })
    }
    put({ ready: true, progress: 1 })
  } catch { put({ failed: true }) } finally { running = false }
}

export function usePack() {
  const [s, set] = useState(state)
  useEffect(() => { listeners.add(set); set(state); return () => { listeners.delete(set) } }, [])
  return s
}
