// Plays recordings in both engines, in Chromium offline. Needs `vite preview --port 4179` and private/.
// Usage: node scripts/voice.e2e.mjs <webkit|chromium> <screenshot dir>
import { chromium, webkit, devices } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
const [engine, out] = process.argv.slice(2), ios = engine === 'webkit'
mkdirSync(out, { recursive: true })
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) process.exitCode = 1 }
const b = await (ios ? webkit : chromium).launch()
const ctx = await b.newContext({ ...devices[ios ? 'iPhone 14' : 'Pixel 7'], locale: 'pl-PL', colorScheme: ios ? 'light' : 'dark' })
await ctx.addInitScript(() => {
  Object.defineProperty(navigator, 'standalone', { value: true })
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () { window.player = this; return play.call(this) }
})
const p = await ctx.newPage(), errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => m.type() === 'error' && !/ERR_INTERNET|Failed to fetch|WebGL/.test(m.text()) && errors.push(m.text()))
const go = async (h) => { await p.evaluate((x) => { location.hash = x }, h); await p.waitForTimeout(400) }
const heard = async (what, rate = 1) => {
  const r = await p.waitForFunction(() => window.player?.currentTime > 0.15 && { rate: player.playbackRate, duration: player.duration, src: player.src }, null, { timeout: 5000 }).then((x) => x.jsonValue(), () => null)
  ok(r && r.rate === rate && r.duration > 0.5, `${what}: ${r ? `${r.duration.toFixed(1)} s at ${r.rate}` : 'silent'}`)
  await p.evaluate(() => { window.player = undefined })
  return r
}
const shot = (n) => p.screenshot({ path: `${out}/${engine}-voice-${n}.png` })

await p.goto('http://localhost:4179/')
await p.fill('#phrase', readFileSync('private/passphrase.txt', 'utf8').trim()); await p.press('#phrase', 'Enter')
await p.locator('.setup .btn.big').click({ timeout: 60000 })
if (!ios) { await go('/guide/about'); await p.waitForFunction(() => /Skaner menu też jest zapisany/.test(document.body.innerText), null, { timeout: 60000 }); await ctx.setOffline(true); await p.reload(); await p.waitForSelector('.tabs') }

await go('/guide/phrases'); await shot('phrases')
const hear = p.locator('.phrases .hear')
await hear.first().click(); const woman = await heard('phrase, woman')
await p.waitForFunction(() => !document.querySelector('.hear[aria-pressed=true]'), null, { timeout: 5000 }); ok(true, 'button resets at the end')
await p.locator('.chips button').nth(1).click(); await hear.first().click(); const man = await heard('phrase, man'); ok(woman?.duration !== man?.duration, 'the man has his own recording')
await hear.nth(7).click(); await hear.nth(7).click(); ok(await p.locator('.hear[aria-pressed=true]').count() === 0, 'second tap stops')
await p.locator('.numbers button').nth(4).click(); await heard('number')
await p.locator('.phrases button').nth(0).click(); await p.locator('.show .say .btn').nth(1).click(); await heard('phrase card, slowly', 0.7); await shot('card'); await p.locator('.show-close').click()
await go('/guide/food/cards'); await p.locator('.actions .btn').first().click(); await p.locator('.show .say .btn').first().click(); const card = await heard('allergy card'); ok(card?.duration > 5, 'allergy card is read in full'); await shot('allergy'); await p.locator('.show-close').click()
await p.waitForTimeout(200); ok(await p.evaluate(() => !window.player || player.paused), 'closing the card stops the voice')
await go('/guide/food'); await p.locator('[data-id=pad-thai]').click(); await p.locator('.dish-page .say .btn').first().click(); await heard('dish'); await shot('dish'); await p.locator('.dish-page header .btn').click()
await go('/plan'); if (!await p.locator('.stay button').count()) await go('/today')
await p.locator('.stay button').first().click(); await p.locator('.show .say .btn').first().click(); const stay = await heard('driver card, from the encrypted itinerary'); ok(stay?.duration > 5, 'driver card is read in full')
ok(!errors.length, 'no page errors ' + [...new Set(errors)].slice(0, 3).join(' | '))
await b.close()
