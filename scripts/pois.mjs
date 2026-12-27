// Turns an Overpass export into the compact offline locator dataset.
// Usage: node scripts/pois.mjs <overpass.json>
import { readFileSync, writeFileSync } from 'node:fs'

const { elements } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const metres = (a, b) => Math.hypot((a[0] - b[0]) * 110570, (a[1] - b[1]) * 110200)

const kind = (t) => {
  const names = [t.name, t['name:en'], t.brand].filter(Boolean).join(' ')
  if (/7[\s-]*eleven|seven[\s-]*eleven|7-11|เซเว่น/i.test(names) && !t.amenity) return 'seven'
  if (t.amenity === 'atm' || (t.amenity === 'bank' && t.atm === 'yes')) return 'atm'
  if (t.amenity === 'pharmacy' || t.shop === 'chemist') return 'pharmacy'
  if (['hospital', 'clinic', 'doctors'].includes(t.amenity)) return 'medical'
  if (t.amenity === 'motorcycle_rental' || t.shop === 'motorcycle_rental') return 'scooter'
  if (t.shop === 'laundry' || t.amenity === 'laundry') return 'laundry'
  if (t.amenity === 'fuel') return 'fuel'
  if (['convenience', 'supermarket'].includes(t.shop)) return 'grocery'
}

const out = []
for (const e of elements) {
  const k = kind(e.tags)
  if (!k) continue
  const p = e.center ?? e
  // The locator only serves the north of Phuket and the Yao islands.
  if (k !== 'seven' && p.lat < 7.98 && p.lon < 98.45) continue
  if (p.lat < 7.9) continue
  const pos = [+p.lat.toFixed(5), +p.lon.toFixed(5)]
  // The same shop is often mapped as both a node and a building.
  if (out.some((o) => o[0] === k && metres([o[1], o[2]], pos) < (k === 'atm' ? 15 : 45))) continue
  const name = k === 'seven' ? '' : (e.tags['name:en'] ?? e.tags.name ?? e.tags.brand ?? e.tags.operator ?? '')
  out.push([k, ...pos, name.slice(0, 48), (e.tags.opening_hours ?? '').slice(0, 40)])
}
writeFileSync('src/data/pois.json', JSON.stringify({ updated: new Date().toISOString().slice(0, 10), items: out }))
const n = {}
out.forEach((o) => (n[o[0]] = (n[o[0]] ?? 0) + 1))
const isl = out.filter((o) => o[2] > 98.5)
console.log(n, 'islands:', isl.map((o) => o.slice(0, 4).join(' ')).join('\n'))
