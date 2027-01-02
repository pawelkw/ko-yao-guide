// Browses dishes and scans a menu in both engines. Chromium does it offline. Needs `vite preview --port 4179` and private/.
// Usage: node scripts/food.e2e.mjs <webkit|chromium> <screenshot dir> [menu photos...]
import { chromium, webkit, devices } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { DISHES } from '../src/data/dishes.ts'
const [engine, out, ...photos] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const ios = engine === 'webkit'
const b = await (ios ? webkit : chromium).launch()
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) process.exitCode = 1 }

// A menu drawn here, so no real restaurant's photo is needed in the repository.
const MENU = [['ผัดไทยกุ้งสด', 120, 'pad-thai'], ['ข้าวผัดปู', 100, 'khao-pad'], ['ผัดกะเพราหมูสับ', 80, 'pad-kaprao'], ['แกงเขียวหวานไก่', 120, 'green-curry'], ['ต้มยำกุ้ง', 180, 'tom-yum'], ['ส้มตำไทย', 60, 'som-tam'], ['แกงมัสมั่นเนื้อ', 150, 'massaman'], ['ปลากะพงนึ่งมะนาว', 350, 'pla-neung-manao'], ['หมึกทอดพริกเกลือ', 160, null], ['ข้าวเหนียวมะม่วง', 90, 'mango-sticky-rice']]
const draw = await b.newPage({ viewport: { width: 900, height: 1200 } })
await draw.setContent(`<body style="margin:60px;background:#fbf3df;font:44px Thonburi,'Noto Sans Thai',sans-serif;rotate:1.5deg"><h1 style="font-size:60px">รายการอาหาร</h1>${MENU.map(([n, p]) => `<p style="display:flex;justify-content:space-between;margin:34px 0">${n}<span>${p}</span></p>`).join('')}`)
const menu = { name: 'menu.png', mimeType: 'image/png', buffer: await draw.screenshot() }
await draw.close()

const ctx = await b.newContext({ ...devices[ios ? 'iPhone 14' : 'Pixel 7'], locale: 'pl-PL', colorScheme: ios ? 'light' : 'dark' })
await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
const p = await ctx.newPage(), errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_INTERNET|Failed to fetch|WebGL|GL Driver/.test(m.text()) && errors.push(m.text()))
const shot = (n, full = false) => p.screenshot({ path: `${out}/${engine}-food-${n}.png`, fullPage: full })
const go = async (h) => { await p.evaluate((x) => { location.hash = x }, h); await p.waitForTimeout(300) }
await p.goto('http://localhost:4179/')
await p.fill('#phrase', readFileSync('private/passphrase.txt', 'utf8').trim()); await p.press('#phrase', 'Enter')
await p.locator('.setup .btn.big').click({ timeout: 60000 })
if (!ios) {
  await go('/guide/about')
  await p.waitForFunction(() => /Skaner menu też jest zapisany/.test(document.body.innerText), null, { timeout: 60000 }); ok(true, 'scanner saves itself after the app')
  await ctx.setOffline(true); await p.reload(); await p.waitForSelector('.tabs')
}

await go('/guide/food'); await shot('list')
const count = () => p.locator('.dish').count()
ok(await count() === DISHES.length, 'all dishes listed: ' + await count())
await p.locator('.chips button').nth(2).click(); await shot('noodles'); const noodles = await count(); ok(noodles > 5 && noodles < 30, `noodles only: ${noodles}`)
await p.locator('.chips button').nth(0).click()
await p.fill('input[type=search]', 'krewetki'); ok(await count() > 5 && await count() < 60, 'search by ingredient: ' + await count())
await p.fill('input[type=search]', 'LIŚCIE LIMONKI zupa'); ok(await count() > 0, 'search ignores case and accents'); await p.fill('input[type=search]', 'zzz'); ok(await count() === 0, 'says when nothing fits'); await p.fill('input[type=search]', '')
await p.locator('.filters summary').click(); await p.locator('.filters .seg button').nth(0).click()
ok(await p.locator('.heat:not(.h0)').count() === 0 && await count() > 10, 'heat limit'); await p.locator('.filters .seg button').nth(3).click()
await p.locator('.options button').nth(0).click(); ok(await p.locator('[data-id=pad-thai]').count() === 0 && await count() < DISHES.length, 'peanut dishes hidden'); ok(await p.locator('[data-id=panang] .warn.maybe').count() === 1, 'possible peanuts flagged, not hidden'); await shot('filters')
await p.locator('.filters summary').click()
await p.locator('[data-id=panang]').click(); await p.waitForTimeout(300); await shot('detail')
await p.locator('.dish-page .actions:not(.say) .btn').nth(1).click(); ok(/ถั่วลิสง/.test(await p.locator('.show-thai').innerText()), 'peanut card opens from the dish'); await p.locator('.show-close').click(); await p.locator('.dish-page header .btn').click()
await p.waitForSelector('dialog', { state: 'detached', timeout: 3000 }); ok(true, 'dish closes')

await go('/guide/food/scan'); await shot('scan-start')
const read = async (file, name) => {
  const t = Date.now(), before = await p.locator('.stage img').getAttribute('src', { timeout: 200 }).catch(() => null)
  await p.locator('input[type=file]').nth(1).setInputFiles(file)
  await p.waitForFunction((x) => !document.querySelector('.scan-state progress') && document.querySelector('.stage img') && document.querySelector('.stage img').src !== x, before, { timeout: 90000 })
  await p.waitForTimeout(200); await shot(name, true)
  const ids = await p.locator('.dish').evaluateAll((x) => x.map((e) => e.dataset.id))
  console.log(`     ${name}: ${ids.length} dishes, ${await p.locator('.guesses li').count()} guesses, ${Date.now() - t} ms`)
  return ids
}
const ids = await read(menu, 'scan'), want = MENU.flatMap((x) => x[2] ?? [])
ok(want.every((x) => ids.includes(x)) && ids.length === want.length, `reads the menu${ios ? '' : ' offline'}: ${ids.join(' ')}`)
ok(await p.locator('.guesses li').count() === 1, 'unknown dish decoded: ' + await p.locator('.guesses b').allInnerTexts())
ok(await p.locator('[data-id=pad-thai] .warn').count() === 1, 'my allergen is flagged on the scanned menu')
await p.locator('.stage .found').first().click(); ok(await p.locator('.dish-page h2').innerText() === 'Pad thai', 'tapping the photo opens the dish'); await p.locator('.dish-page header .btn').click()
await go('/guide/food'); await go('/guide/food/scan'); ok(await p.locator('.dish').count() === ids.length, 'result survives leaving the screen')
await read({ name: 'x.txt', mimeType: 'image/png', buffer: Buffer.from('not an image') }, 'broken'); ok(/Nie udało się/.test(await p.locator('.scan-state').innerText()), 'broken file explained')
for (const f of photos) await read(f, basename(f).replace(/\W/g, '-'))
for (const w of [320, 390]) { await p.setViewportSize({ width: w, height: 700 }); for (const l of [1, 0]) { await p.locator('.langs button').nth(l).click(); for (const h of ['', '/scan', '/cards']) { await go('/guide/food' + h); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) ok(false, `overflow ${h} ${w}px`) } } }
await go('/guide/food'); await shot('narrow')
const kept = await p.evaluate(() => JSON.stringify(localStorage)); ok(!/blob:|ผัด/.test(kept), 'nothing from the photo is stored')
ok(errors.length === 0, 'no page errors ' + [...new Set(errors)].slice(0, 3).join(' | '))
await b.close()
