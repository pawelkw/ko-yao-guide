// Fails the build if anything from the private itinerary, or personal data, is readable in published files.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const SKIP = new Set(['node_modules', '.git', 'private'])
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (SKIP.has(e.name) ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))
const files = walk('.')
const generic = [/[\w.+-]+@(?!2x|protomaps|fontsource|preact|types|maplibre|mapbox)[\w-]+\.(com|pl|net|org)\b/i, /-----BEGIN [A-Z ]*PRIVATE KEY/, /\b(ghp|github_pat|sk|AKIA)[-_A-Za-z0-9]{16,}/, /\/Users\/[a-z]/i]
const secrets = new Set()
if (existsSync('private/trip.json')) {
  const trip = JSON.parse(readFileSync('private/trip.json', 'utf8'))
  trip.flights.forEach((f) => { secrets.add(f.no); secrets.add(f.dep.slice(0, 16)) })
  trip.stays.forEach((s) => { s.name.split(', ').forEach((n) => secrets.add(n)); secrets.add(s.addr); secrets.add(s.addrTh); if (s.phone) { secrets.add(s.phone); secrets.add(`${s.lat}`) } })
  trip.days.forEach((d) => { secrets.add(d.date); d.note?.forEach((n) => secrets.add(n)) })
  if (existsSync('private/passphrase.txt')) secrets.add(readFileSync('private/passphrase.txt', 'utf8').trim())
  for (const x of JSON.parse(readFileSync('private/places.json', 'utf8'))) {
    x.text.forEach((n) => secrets.add(n))
    if (x.query) secrets.add(x.query)
    if (x.kind === 'eat' || x.kind === 'sweet') secrets.add(x.name)
  }
} else console.warn('leakcheck: no private/trip.json here, checking generic patterns only')

const hits = []
for (const f of files) {
  if (/\.(png|webp|woff2?|pbf|pmtiles|onnx|wasm)$/.test(f) || f === 'package-lock.json') continue
  const body = readFileSync(f, 'utf8')
  for (const s of secrets) if (s && body.includes(s)) hits.push(`${f}: itinerary detail (${s.length} characters)`)
  if (f.endsWith('trip.sealed.json')) continue // Random base64 sometimes looks like an API key.
  for (const g of generic) { const m = body.match(g); if (m) hits.push(`${f}: ${m[0].slice(0, 24)}`) }
}
if (hits.length) { console.error('leakcheck FAILED\n' + hits.join('\n')); process.exit(1) }
console.log(`leakcheck: ${files.length} files clean, ${secrets.size} private strings tested`)
