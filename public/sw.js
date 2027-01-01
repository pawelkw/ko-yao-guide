const FILES = /*FILES*/[]
// The menu scanner. Large and optional, so the page fetches it after the app itself is saved.
const PACK = /*PACK*/[]
const CACHE = 'files'
const root = new URL('./', self.location.href).href
const byUrl = new Map([...FILES, ...PACK].map(([f, rev]) => [root + f, `${root}${f}?rev=${rev}`]))
const total = FILES.reduce((n, f) => n + f[2], 0)

const tell = async (msg) => {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg)
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    let done = 0
    // One at a time: each finished file is kept, so a dropped connection resumes instead of restarting.
    for (const [f, , size] of FILES) {
      const key = byUrl.get(root + f)
      if (!(await cache.match(key))) {
        const res = await fetch(root + f, { cache: 'no-cache' })
        if (!res.ok) throw new Error(`${f}: ${res.status}`)
        await cache.put(key, res)
      }
      done += size
      await tell({ type: 'progress', value: total ? done / total : 1 })
    }
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const keep = new Set(byUrl.values())
    for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req)
    await self.clients.claim()
    await tell({ type: 'ready' })
  })())
})

self.addEventListener('message', (e) => {
  if (e.data === 'update') self.skipWaiting()
  if (e.data === 'pack') e.source.postMessage({ type: 'pack', files: PACK.map(([f, , size]) => ({ url: root + f, key: byUrl.get(root + f), size })) })
})

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  if (url.origin !== self.location.origin) return
  url.search = ''
  url.hash = ''
  const key = byUrl.get(e.request.mode === 'navigate' ? root + 'index.html' : url.href)
  if (!key) return
  e.respondWith((async () => (await (await caches.open(CACHE)).match(key)) ?? fetch(e.request))())
})
