// First visit in a browser, before the app is installed. Needs `vite preview --port 4179` and private/.
// Usage: node scripts/setup.e2e.mjs <output dir>
import { chromium, webkit, devices } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
import decodeQR from 'qr/decode.js'
const out = process.argv[2]
mkdirSync(out, { recursive: true })
const URL0 = 'http://localhost:4179/'
const pass = readFileSync('private/passphrase.txt', 'utf8').trim()
const place = JSON.parse(readFileSync('private/places.json', 'utf8'))[0].name
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) process.exitCode = 1 }
const errors = []
const [wk, ch] = await Promise.all([webkit.launch(), chromium.launch()])
async function visit(browser, options, hash = '', before) {
  const ctx = await browser.newContext(options)
  if (before) await ctx.addInitScript(before, place)
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(URL0 + hash); await p.waitForSelector('.setup')
  return p
}
const fits = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
const closed = async (p) => await p.locator('#phrase, .tabs, .place, .route').count() === 0

const i = await visit(wk, { ...devices['iPhone 14'] }, '#/explore/noi')
ok(await closed(i) && await i.locator('.howto li').count() === 4, 'iPhone: only the installation steps, whatever the link')
ok(await i.evaluate(async () => !(await navigator.serviceWorker?.getRegistration())), 'iPhone: nothing downloaded in Safari')
await i.screenshot({ path: `${out}/setup-iphone.png`, fullPage: true })
await i.evaluate(() => { location.hash = '/sos' }); await i.waitForSelector('a[href^="tel:"]'); ok(true, 'iPhone: emergency numbers work without installing')
await i.setViewportSize({ width: 320, height: 640 }); await i.evaluate(() => { location.hash = '' }); await i.waitForSelector('.setup')
for (const l of [0, 1]) { await i.locator('.langs button').nth(l).click(); ok(await fits(i), `iPhone: fits 320px, language ${l}`) }

const a = await visit(ch, { ...devices['Pixel 7'], colorScheme: 'dark' }, '#/plan')
ok(await closed(a) && await a.locator('.howto li').count() === 3, 'Android: menu steps when Chrome offers no prompt')
await a.screenshot({ path: `${out}/setup-android-menu.png`, fullPage: true })
await a.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.asked = true; return { outcome: 'accepted' } }; dispatchEvent(e) })
await a.waitForSelector('.btn.big'); await a.screenshot({ path: `${out}/setup-android.png` }); await a.locator('.btn.big').click()
ok(await a.evaluate(() => window.asked) && await a.locator('.howto').count() === 0, 'Android: the button opens the system prompt, no menu steps behind it')
await a.evaluate(() => dispatchEvent(new Event('appinstalled'))); await a.waitForFunction(() => /^Aplikacja się instaluje/.test(document.querySelector('h1').textContent)); ok(await closed(a), 'Android: then sends the person to the icon')

const n = await visit(ch, { ...devices['Pixel 7'] })
await n.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => ({ outcome: 'dismissed' }); dispatchEvent(e) })
await n.locator('.btn.big').click(); await n.waitForSelector('.howto'); ok(true, 'Android: menu steps after declining the prompt')

const f = await visit(ch, { ...devices['Pixel 7'], userAgent: devices['Pixel 7'].userAgent + ' [FB_IAB/Orca-Android;FBAV/500]' })
ok(await f.locator('.howto').count() === 0 && await f.locator('.aside .btn').count() === 1, 'chat app browser: asks to open Chrome')

const d = await visit(ch, { viewport: { width: 1200, height: 900 } })
const png = await d.evaluate(async () => { const s = document.querySelector('.qr svg').cloneNode(true); s.setAttribute('width', 400); s.setAttribute('height', 400); const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); await img.decode(); const c = document.createElement('canvas'); c.width = c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 400); g.drawImage(img, 0, 0, 400, 400); return [...g.getImageData(0, 0, 400, 400).data] })
ok(decodeQR({ width: 400, height: 400, data: new Uint8ClampedArray(png) }) === URL0, 'computer: the code opens this address on a phone')
await d.screenshot({ path: `${out}/setup-computer.png` })
await d.locator('.setup .btn').last().click(); await d.waitForSelector('#phrase'); ok(true, 'computer: can continue in the browser')

// Someone who already used the app in Safari must not lose the plan.
const o = await visit(wk, { ...devices['iPhone 14'] }, '', (n) => { if (!sessionStorage.app) Object.defineProperty(navigator, 'standalone', { value: true }); localStorage.setItem('saved', JSON.stringify([n])) })
await o.fill('#phrase', pass); await o.press('#phrase', 'Enter'); await o.locator('.setup .btn.big').click({ timeout: 30000 }); await o.waitForSelector('.tabs')
await o.evaluate(() => { sessionStorage.app = 'safari' }); await o.reload(); await o.waitForSelector('.howto')
const code = await o.evaluate(async () => { let got = ''; navigator.clipboard.writeText = async (x) => { got = x }; [...document.querySelectorAll('button')].find((x) => x.textContent === 'Kopiuj plan').click(); await new Promise((r) => setTimeout(r, 50)); return got })
ok(/^YAO1[A-Z2-7]{8,}$/.test(code), 'iPhone: a plan made in Safari can be taken along')
await o.screenshot({ path: `${out}/setup-iphone-plan.png`, fullPage: true })
ok(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '))
await Promise.all([wk.close(), ch.close()])
