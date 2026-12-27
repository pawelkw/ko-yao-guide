import test from 'node:test'
import assert from 'node:assert/strict'
import encodeQR from 'qr'
import decodeQR from 'qr/decode.js'
import { PLACES, setPlaces } from '../src/data/places.ts'
import { changes, decode, encode, keyOf, merge, placeId, same } from '../src/lib/sync.ts'

const DAYS = Array.from({ length: 16 }, (_, i) => `2030-03-${String(i + 1).padStart(2, '0')}`)
// The real list is encrypted and not available in CI. seal.mjs checks that its ids are unique.
const used = new Set()
setPlaces(Array.from({ length: 140 }, (_, i) => ({ name: `Place ${i}` })).filter(({ name }) => !used.has(placeId(name)) && used.add(placeId(name))))
let seed = 7
const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
const T0 = 1_798_000_000
const random = (size, spread) => {
  const doc = {}
  while (Object.keys(doc).length < size) doc[keyOf(rnd(4) ? DAYS[rnd(16)] : '', PLACES[rnd(PLACES.length)].name)] = { on: rnd(3) > 0, pos: rnd(9), at: T0 + rnd(spread) }
  return doc
}

test('codes survive a round trip, also wrapped in a message', () => {
  for (const size of [0, 1, 40, 150]) {
    const doc = random(size, 2_000_000)
    const code = encode(doc, DAYS)
    assert.ok(!DAYS.some((d) => code.includes(d)))
    assert.deepEqual(decode(code, DAYS), { doc, skipped: 0 })
    assert.ok(same(decode(`\n${code.replace(/(.{40})/g, '$1\n').toLowerCase()} `, DAYS).doc, doc))
  }
})
test('damaged and foreign codes are refused', () => {
  const code = encode(random(30, 9000), DAYS)
  for (const bad of ['', 'https://example.org', 'YAO1', code.slice(0, -4), code.slice(0, 40) + (code[40] === 'A' ? 'B' : 'A') + code.slice(41)]) assert.equal(decode(bad, DAYS), null, bad.slice(0, 20))
})
test('both phones end up the same, whatever the order', () => {
  for (let i = 0; i < 300; i++) {
    const [a, b, c] = [random(20, 6), random(20, 6), random(20, 6)] // A narrow time range forces ties.
    assert.ok(same(merge(a, b), merge(b, a)))
    assert.ok(same(merge(merge(a, b), c), merge(a, merge(b, c))))
  }
})
test('a tile removed later does not come back', () => {
  const k = keyOf(DAYS[3], PLACES[0].name)
  const old = { [k]: { on: true, pos: 0, at: T0 } }
  const gone = { [k]: { on: false, pos: 0, at: T0 + 5 } }
  assert.equal(merge(gone, old)[k].on, false)
  assert.deepEqual(changes(old, merge(old, gone)), { added: 0, removed: 1 })
})
test('a very full plan still fits a readable QR code', () => {
  const code = encode(random(150, 2_000_000), DAYS)
  const m = encodeQR(code, 'raw', { ecc: 'low', border: 4 })
  const s = 4, w = m.length * s
  const data = new Uint8ClampedArray(w * w * 4).fill(255)
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (m[(y / s) | 0][(x / s) | 0]) data.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 3)
  assert.equal(decodeQR({ width: w, height: w, data }), code)
  console.log(`150 entries: ${code.length} characters, ${m.length - 8} squares wide`)
})
