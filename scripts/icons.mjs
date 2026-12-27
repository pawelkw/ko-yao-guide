// Renders the app icons from one SVG. Usage: node scripts/icons.mjs
import { chromium } from 'playwright'
const art = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#bfe6e6"/>
<path d="M0 62V48c10-18 22-14 28 4l8 10h14c2-26 10-36 19-35 10 1 11 22 17 30l14 5z" fill="#6aa9a7"/>
<path d="M0 66q12-7 25 0t25 0 25 0 25 0v34H0z" fill="#0b7f86"/>
<g transform="translate(50 60) scale(${pad})"><path d="M-36-7C-20 6 14 5 39-27 36 0 22 13 3 13h-22C-30 13-35 5-36-7Z" fill="#6b3d22" stroke="#fff4dc" stroke-width="2"/>
<path d="M-20-20H8M-17-20v16M5-20v15" stroke="#fff4dc" stroke-width="4" stroke-linecap="round" fill="none"/>
<path d="m33-19 10 8" stroke="#ff3d86" stroke-width="5" stroke-linecap="round"/><path d="m30-15 9 11" stroke="#ffb71b" stroke-width="5" stroke-linecap="round"/><path d="m26-11 6 13" stroke="#35d0a5" stroke-width="5" stroke-linecap="round"/></g></svg>`
const b = await chromium.launch()
for (const [name, size, pad] of [['192', 192, 1], ['512', 512, 1], ['maskable', 512, 0.78], ['apple', 180, 0.95]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } })
  await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${art(pad)}`)
  await p.screenshot({ path: `public/icons/${name}.png` })
}
await b.close()
