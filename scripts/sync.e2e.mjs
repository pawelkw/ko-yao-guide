// Two phones: WebKit shows a code, Chromium reads it through a fake camera, then answers with a text code.
// Needs `vite preview --port 4179` and private/. Usage: node scripts/sync.e2e.mjs <output dir>
import { chromium, webkit, devices } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const out = resolve(process.argv[2])
mkdirSync(out, { recursive: true })
const URL0 = 'http://localhost:4179/'
const pass = readFileSync('private/passphrase.txt', 'utf8').trim()
const D = JSON.parse(readFileSync('private/trip.json', 'utf8')).days.map((d) => d.date)
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) process.exitCode = 1 }
const errors = []

async function phone(browser, device, permissions = []) {
  const ctx = await browser.newContext({ ...devices[device], permissions })
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true })) // As if opened from the home screen.
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await p.goto(`${URL0}#/plan`)
  await p.fill('#phrase', pass); await p.press('#phrase', 'Enter'); await p.locator('.setup .btn.big').click({ timeout: 30000 })
  await p.waitForSelector('.route', { timeout: 30000 })
  return p
}
const go = async (p, h) => { await p.evaluate((x) => { location.hash = x }, h); await p.waitForTimeout(300) }
const put = async (p, day, picks) => {
  await go(p, '/plan'); await p.locator(`#d-${D[day]} .slot`).click()
  for (const i of picks) await p.locator('.choice').nth(i).click()
  await p.locator('.picker header button').click()
}
const state = async (p) => {
  await go(p, '/plan')
  const tiles = await p.locator('.route > li').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('.tile b')].map((b) => b.textContent)))
  await go(p, '/explore/saved')
  return JSON.stringify([tiles, await p.locator('.place-name').allInnerTexts()])
}

/** The code as a hand-held camera would see it: tilted, smaller, slightly blurred, on a grey background. */
async function film(p, file) {
  const png = (await p.locator('.qr').screenshot()).toString('base64')
  const W = 1920, H = 1080
  const grey = await p.evaluate(async ([src, W, H]) => {
    const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode()
    const c = document.createElement('canvas'); c.width = W; c.height = H
    const g = c.getContext('2d')
    g.fillStyle = '#777'; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.rotate(0.12)
    g.drawImage(img, -350, -350, 700, 700)
    const d = g.getImageData(0, 0, W, H).data
    const s = []; for (let i = 0; i < d.length; i += 4) s.push(String.fromCharCode(d[i]))
    return btoa(s.join(''))
  }, [png, W, H])
  const raw = Buffer.from(grey, 'base64')
  const soft = Buffer.from(raw)
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; soft[i] = (raw[i] * 4 + raw[i - 1] + raw[i + 1] + raw[i - W] + raw[i + W]) >> 3 }
  const frame = Buffer.concat([Buffer.from('FRAME\n'), soft.map((v) => 16 + ((v * 219) >> 8)), Buffer.alloc((W * H) / 2, 128)])
  writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), frame, frame]))
}

const wk = await webkit.launch()
const a = await phone(wk, 'iPhone 14')
await put(a, 8, [0, 1, 2]); await put(a, 9, [0, 3]); await put(a, 3, [0, 1, 5])
await go(a, '/explore/yai'); await a.locator('.star').nth(0).click(); await a.locator('.star').nth(2).click()
await go(a, '/plan/sync'); await a.waitForSelector('.qr svg'); await a.screenshot({ path: `${out}/sync-code.png`, fullPage: true })
await film(a, `${out}/camera.y4m`)

const ch = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${out}/camera.y4m`] })
const b = await phone(ch, 'Pixel 7', ['camera', 'clipboard-read', 'clipboard-write'])
await put(b, 8, [4]); await put(b, 12, [0])
await go(b, '/explore/noi'); await b.locator('.star').nth(1).click()
await go(b, '/plan/sync'); await b.locator('.actions .main').click()
await b.waitForSelector('.finder video'); await b.waitForSelector('.synced', { timeout: 15000 }).catch(async (e) => { await b.screenshot({ path: `${out}/sync-stuck.png` }); console.log('video', await b.evaluate(() => { const v = document.querySelector('video'); return v && { ready: v.readyState, w: v.videoWidth, h: v.videoHeight, paused: v.paused, text: document.querySelector('.band').innerText } }), errors); throw e }); await b.screenshot({ path: `${out}/sync-joined.png`, fullPage: true })
ok(/10/.test(await b.locator('.synced p').first().innerText()), 'camera read the code: ' + (await b.locator('.synced').innerText()).replace(/\n+/g, ' '))
ok(await b.evaluate(() => document.querySelector('video') === null), 'camera view closed')

await b.locator('.actions .btn', { hasText: 'Kopiuj kod' }).click()
const code = await b.evaluate(() => navigator.clipboard.readText())
ok(/^YAO1[A-Z2-7]+$/.test(code), `text code copied, ${code.length} characters`)
await a.fill('#code', code.slice(0, -3)); await a.locator('.paste button').click()
ok(await a.locator('#code[aria-invalid=true]').count() === 1, 'cut-off code refused')
await a.fill('#code', code); await a.locator('.paste button').click(); await a.waitForSelector('.synced')
ok((await a.locator('.synced h2').innerText()) === 'Oba telefony mają to samo', 'first phone knows both are the same')
const [sa, sb] = [await state(a), await state(b)]
ok(sa === sb, 'plans and stars are identical')

// Remove on one phone, then scan again.
await go(a, '/plan'); const day = a.locator(`#d-${D[9]}`); const n = await day.locator('.tile').count()
await day.locator('.tile-head').first().click(); await day.locator('.tile-body button').last().click()
await go(a, '/plan/sync'); await b.evaluate(() => { location.hash = '/plan/sync' }); await b.waitForSelector('#code')
await a.waitForSelector('.qr'); const again = await a.evaluate(async () => { let got = ''; navigator.clipboard.writeText = async (x) => { got = x }; [...document.querySelectorAll('button')].find((x) => x.textContent === 'Kopiuj kod').click(); await new Promise((r) => setTimeout(r, 50)); return got })
await b.fill('#code', again); await b.locator('.paste button').click(); await b.waitForSelector('.synced')
await go(b, '/plan'); ok(await b.locator(`#d-${D[9]} .tile`).count() === n - 1, 'removal reaches the other phone')
await b.reload(); await b.waitForSelector('.route'); ok(await state(a) === await state(b), 'still identical after reload')

const ctx = await ch.newContext({ ...devices['Pixel 7'] }); await ctx.addInitScript((NAME) => { Object.defineProperty(navigator, 'standalone', { value: true }); navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); localStorage.setItem('plan', JSON.stringify({ [JSON.parse('"DAY"')]: [NAME] }).replace('DAY', new URLSearchParams(location.search).get('d'))); localStorage.setItem('saved', JSON.stringify([NAME])) }, JSON.parse(readFileSync('private/places.json', 'utf8')).find((x) => x.area === 'yai').name)
const c = await ctx.newPage(); await c.goto(`${URL0}?d=${D[8]}#/plan`); await c.fill('#phrase', pass); await c.press('#phrase', 'Enter'); await c.locator('.setup .btn.big').click({ timeout: 30000 }); await c.waitForSelector('.route', { timeout: 30000 })
ok(await c.locator(`#d-${D[8]} .tile`).count() === 1, 'plan made before this version is kept')
await go(c, '/plan/sync'); await c.locator('.actions .main').click(); await c.waitForSelector('[role=alert]'); ok(true, 'refused camera is explained')
ok(errors.length === 0, 'no page errors ' + errors.slice(0, 3).join(' | '))
await wk.close(); await ch.close()
