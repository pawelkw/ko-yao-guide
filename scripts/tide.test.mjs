import test from 'node:test'
import assert from 'node:assert/strict'
import { extremes } from '../src/lib/tide.ts'
import { sun } from '../src/lib/sun.ts'

// Published predictions for Ko Yao Noi (seatemperatu.re, read 27 Dec 2026), Thai time.
// Heights are left out: the bay amplifies high water compared with the gauge, and the app shows times only.
const PUBLISHED = [
  ['2026-12-28', [['01:13', 3.38], ['07:40', 0.42], ['13:50', 2.94], ['19:46', 0.81]]],
  ['2026-12-30', [['02:37', 2.9], ['09:05', 0.8], ['15:22', 2.67], ['21:24', 1.2]]],
]
test('tides agree with a published table within 15 minutes', () => {
  for (const [day, rows] of PUBLISHED) {
    const start = Date.parse(`${day}T00:00:00+07:00`)
    const got = extremes(start, start + 86_400_000)
    assert.equal(got.length, rows.length)
    rows.forEach(([time], i) => {
      const off = Math.abs(got[i].at - Date.parse(`${day}T${time}:00+07:00`)) / 60_000
      assert.ok(off <= 15, `${day} ${time}: ${off} min off`)
    })
  }
})
test('sunrise and sunset agree with Open-Meteo within 3 minutes', () => {
  const s = sun(Date.parse('2026-12-27T00:00:00+07:00'), 8.12, 98.62)
  assert.ok(Math.abs(s.rise - Date.parse('2026-12-27T06:36:00+07:00')) < 180_000, new Date(s.rise).toISOString())
  assert.ok(Math.abs(s.set - Date.parse('2026-12-27T18:16:00+07:00')) < 180_000, new Date(s.set).toISOString())
})
