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
  for (const s of ['หมูกรอบ', 'น้ำพริกเผา', 'น้ำเปล่า', 'น้ำแข็ง', 'ไข่ดาว', 'Protein shake 120', 'รายการอาหาร', '120 บาท', '']) assert.deepEqual(ids(s), [], s)
})

test('names what the menu adds and decodes unknown dishes', () => {
  assert.deepEqual(readLine('ข้าวผัดกุ้ง').extra.map((x) => x.name[0]), ['prawns'])
  assert.deepEqual(readLine('ผัดกะเพราปลาหมึก').extra.map((x) => x.name[0]), ['squid'])
  assert.deepEqual(readLine('หมึกทอดพริกเกลือ').guess.map((x) => x.name[0]), ['squid', 'fried', 'chilli and salt'])
  assert.deepEqual(readLine('ร้านอาหารเปิดทุกวัน').guess, [])
})

test('uses the letters the reader was unsure about', () => {
  const certain = (c) => [[c, 0.99]]
  // The best guess is "ตัมยำ", but the tone mark that makes it ต้มยำ came a close second.
  const slices = [certain('ต'), [['ั', 0.55], ['้', 0.44]], certain('ม'), [], certain('ย'), certain('ำ')]
  assert.deepEqual(readLine('ตัมยำ', slices).hits.map((h) => h.dish.id), ['tom-yum'])
  assert.deepEqual(readLine('ตัมยำ', slices.map((x) => x.length > 1 ? certain('ั') : x)).hits, [])
})

test('accepts the many English spellings of Thai names', () => {
  const seen = { 'Beef Grapao': 'pad-kaprao', 'Pad Gra Prau with onions': 'pad-kaprao', 'Kra Paow Kai': 'pad-kaprao', 'Larp Ped---Duck': 'larb', 'Tom Khar Goong': 'tom-kha-gai', 'TOMKHA SEAFOOD': 'tom-kha-gai', 'Poh Pia Tord': 'spring-rolls', 'Rad Nar': 'rad-na', 'Tom Yum Ta Lay': 'tom-yum' }
  for (const [text, id] of Object.entries(seen)) assert.deepEqual(ids(text), [id], text)
})

test('does not take a sauce or side in a description for a dish', () => {
  for (const s of ['Crisp parcels served with sweet and sour sauce', 'Roasted duck with steamed rice', 'paper served with sweet & sour sauce', 'King prawns with mixed vegetables', 'bamboo shoot with Red curry paste']) assert.deepEqual(ids(s), [], s)
})
