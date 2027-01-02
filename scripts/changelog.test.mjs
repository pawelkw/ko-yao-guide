import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CHANGELOG } from '../src/data/changelog.ts'

test('the changelog matches the app version and runs from newest to oldest', () => {
  const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
  assert.equal(read('package.json').version, CHANGELOG[0].version)
  assert.equal(read('package-lock.json').version, CHANGELOG[0].version)
  CHANGELOG.forEach((x, i) => {
    assert.match(x.version, /^\d+\.\d+\.\d+$/); assert.equal(new Date(x.date).toISOString().slice(0, 10), x.date)
    assert.ok(x.changes.length && x.changes.flat().every((s) => s.trim()), x.version)
    const older = CHANGELOG[i + 1]
    if (!older) return
    assert.ok(x.date >= older.date, `${x.version} is dated before ${older.version}`)
    const [a, b, c] = x.version.split('.').map(Number), [d, e, f] = older.version.split('.').map(Number)
    // One step at a time, so a skipped or repeated number shows up here.
    assert.ok((a === d && b === e && c === f + 1) || (a === d && b === e + 1 && c === 0) || (a === d + 1 && b === 0 && c === 0), `${older.version} to ${x.version}`)
  })
})
