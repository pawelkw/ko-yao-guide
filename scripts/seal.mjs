// Encrypts private/trip.json and private/places.json into public/trip.sealed.json (AES-256-GCM, PBKDF2-SHA256).
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { placeId } from '../src/lib/sync.ts'
import { randomInt, webcrypto as c } from 'node:crypto'

const ITER = 1_000_000
const OUT = 'public/trip.sealed.json'
const PASS = 'private/passphrase.txt'
const b64 = (u) => Buffer.from(u).toString('base64')

if (!existsSync(PASS)) {
  const res = await fetch('https://www.eff.org/files/2016/07/18/eff_large_wordlist.txt')
  if (!res.ok) throw new Error(`Word list download failed: ${res.status}`)
  const words = (await res.text()).trim().split('\n').map((l) => l.split('\t')[1])
  if (words.length !== 7776) throw new Error('Unexpected word list')
  writeFileSync(PASS, Array.from({ length: 5 }, () => words[randomInt(7776)].replace(/-/g, '')).join('-') + '\n', { mode: 0o600 })
}
const places = JSON.parse(readFileSync('private/places.json', 'utf8'))
const trip = JSON.parse(readFileSync('private/trip.json', 'utf8'))
for (const s of trip.stays) {
  const f = `private/voice/${s.id}.mp3`
  if (existsSync(f)) s.audio = readFileSync(f).toString('base64')
  else console.warn(`No recording of the driver card for ${s.id}. Add it to private/say.json and run scripts/voice.py`)
}
const known = new Set(places.map((x) => x.name))
if (new Set(places.map((x) => placeId(x.name))).size !== places.length) throw new Error('Two places share an id. It comes from the name, so change one of the names')
const lost = trip.days.flatMap((d) => d.rec ?? []).filter((n) => !known.has(n))
if (lost.length) throw new Error(`Recommended but not in private/places.json: ${lost.join(', ')}`)

const pass = readFileSync(PASS, 'utf8').trim()
const plain = new TextEncoder().encode(JSON.stringify({ ...trip, places }))

// Phones remember the derived key, not the passphrase. Keeping the salt lets them open
// an updated itinerary without asking again. Delete the output file to force a new salt.
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null
const salt = old ? Buffer.from(old.salt, 'base64') : c.getRandomValues(new Uint8Array(16))
const iv = c.getRandomValues(new Uint8Array(12))
const base = await c.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
const key = await c.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt'])
const data = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
writeFileSync(OUT, JSON.stringify({ v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) }))
console.log(`Sealed ${plain.length} bytes to ${OUT}. Passphrase is in ${PASS}.`)
