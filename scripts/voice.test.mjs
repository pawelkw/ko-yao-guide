import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { recordings } from '../src/data/spoken.ts'
import { readVoice } from '../src/lib/voice.ts'

test('every Thai text has an up-to-date recording, and nothing else is published', () => {
  const file = readFileSync('public/voice.bin'), { index, start } = readVoice(new Uint8Array(file).buffer), want = recordings()
  assert.equal(new Set(want.map(([name]) => name)).size, want.length, 'two texts share a clip name')
  assert.deepEqual(Object.entries(index).map(([name, [, , text]]) => [name, text]), want, 'run scripts/voice.py')
  for (const [name, [at, size]] of Object.entries(index)) {
    assert.ok(size > 1500, `${name} is nearly empty`)
    // Every MP3 frame starts with eleven set bits.
    assert.ok(file[start + at] === 0xff && (file[start + at + 1] & 0xe0) === 0xe0, `${name} is not an MP3`)
  }
  assert.equal(start + Object.values(index).at(-1)[0] + Object.values(index).at(-1)[1], file.length)
})
