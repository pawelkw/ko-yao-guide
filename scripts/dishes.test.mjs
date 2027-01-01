import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { ALLERGENS, CATEGORIES, DISHES, INGREDIENTS } from '../src/data/dishes.ts'

test('the dish list is complete and consistent', () => {
  assert.ok(DISHES.length <= 100, `${DISHES.length} dishes`)
  assert.equal(new Set(DISHES.map((x) => x.id)).size, DISHES.length)
  assert.equal(new Set(DISHES.map((x) => x.th)).size, DISHES.length)
  for (const x of DISHES) {
    assert.ok(x.cat in CATEGORIES, x.id)
    assert.ok(Object.values(x.flavour).every((n) => n >= 0 && n <= 3), x.id)
    for (const i of x.ingredients) assert.ok(i in INGREDIENTS, `${x.id}: ${i}`)
    for (const a of [...x.usual, ...x.maybe]) assert.ok(a in ALLERGENS, `${x.id}: ${a}`)
    assert.ok(!x.usual.some((a) => x.maybe.includes(a)), `${x.id}: an allergen is listed twice`)
  }
})

// A listed ingredient with a known allergen must be reflected in the warning.
const CARRIES = {
  P: 'peanuts', N: 'cashews', C: 'prawns crab seafood driedShrimp shrimpPaste', M: 'squid clams oysters seafood oysterSauce',
  F: 'fish fishBalls fishSauce fermentedFish fishInnards driedFish', E: 'egg eggNoodles', D: 'milk condensedMilk butter',
  G: 'eggNoodles soySauce oysterSauce soyPaste flour batter breadcrumbs springRoll', S: 'soySauce tofu soyPaste redTofu oysterSauce', Z: 'sesame',
}
test('every allergen in the ingredients is declared', () => {
  const gaps = DISHES.flatMap((x) => Object.entries(CARRIES).flatMap(([a, from]) =>
    from.split(' ').filter((i) => x.ingredients.includes(i) && ![...x.usual, ...x.maybe].includes(a)).map((i) => `${x.id}: ${i} needs ${a}`)))
  assert.deepEqual(gaps, [])
})

test('photos exist and name their author and licence', () => {
  const photos = JSON.parse(readFileSync('src/data/dish-photos.json', 'utf8'))
  const listed = Object.entries(photos).flatMap(([id, list]) => {
    assert.ok(DISHES.some((x) => x.id === id) && list.length <= 3, id)
    return list.map((x) => { assert.ok(x.by && /^(CC|Public domain)/.test(x.license) && x.url.startsWith('https://'), x.file); return x.file })
  })
  assert.deepEqual(readdirSync('public/food').sort(), listed.sort())
})
