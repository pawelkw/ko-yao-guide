import test from 'node:test'
import assert from 'node:assert/strict'
import { DISHES } from '../src/data/dishes.ts'
import { readLine } from '../src/lib/match.ts'

const ids = (s) => readLine(s).hits.map((h) => h.dish.id)

test('every spelling of a dish finds that dish', () => {
  const wrong = DISHES.flatMap((x) => [x.th, x.name, ...x.also].filter((s) => !ids(s).includes(x.id)).map((s) => `${x.id}: ${s} -> ${ids(s)}`))
  assert.deepEqual(wrong, [])
})

test('reads text as the scanner really returns it', () => {
  // Misread letters and lost tone marks, taken from scans of real menus.
  const seen = { 'ปอเปียะทอด': 'spring-rolls', 'กังผักกระเพรา': 'pad-kaprao', 'แกงเลียงกุ้ง': 'gaeng-liang', 'ปลาทอกน้ำปลา': 'pla-tod-nam-pla', 'ก้วยเตี้ยวลูกซึ้นปลา': 'noodle-soup', 'Deep Fried Spring Rolls': 'spring-rolls', 'ลาบหมู 80': 'larb' }
  for (const [text, id] of Object.entries(seen)) assert.deepEqual(ids(text), [id], text)
  assert.deepEqual(ids('ลาบ/น้ำตก'), ['larb', 'nam-tok'])
})

test('does not turn other food into a listed dish', () => {
  for (const s of ['หมูกรอบ', 'น้ำพริกเผา', 'ผัดเขียวหวาน', 'กระเพาะปลา', 'น้ำเปล่า', 'ข้าวสวย', 'Protein shake 120', 'รายการอาหาร', '120 บาท', '']) assert.deepEqual(ids(s), [], s)
})

test('names what the menu adds and decodes unknown dishes', () => {
  assert.deepEqual(readLine('ข้าวผัดกุ้ง').extra.map((x) => x.name[0]), ['prawns'])
  assert.deepEqual(readLine('ผัดกะเพราปลาหมึก').extra.map((x) => x.name[0]), ['squid'])
  assert.deepEqual(readLine('หมึกทอดพริกเกลือ').guess.map((x) => x.name[0]), ['squid', 'fried', 'chilli and salt'])
  assert.deepEqual(readLine('ร้านอาหารเปิดทุกวัน').guess, [])
})
