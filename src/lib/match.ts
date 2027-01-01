import type { T } from './i18n.ts'
import { DISHES, type Allergen, type Dish } from '../data/dishes.ts'

// Tone marks are tiny on a menu photo and often misread, while dish names stay distinct without them.
const thai = (s: string) => s.normalize('NFC').replace(/ํา/g, 'ำ').replace(/[^ก-ฮะ-ฺเ-ๆ]/g, '').replace(/[็-๎]/g, '')
const latin = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, ' ').trim()

/** Words that look like a dish but are an ingredient or something not in the list. They win over a weaker dish match. */
const DECOYS = ['น้ำพริกเผา', 'หมูกรอบ', 'ต้มขาหมู', 'ผัดพริก', 'ผัดพริกสด', 'ผัดเขียวหวาน', 'กระเพาะปลา', 'ผัดพริกหยวก', 'ไข่ดาว', 'ไข่ต้ม', 'น้ำเปล่า', 'น้ำแข็ง', 'น้ำปลาพริก', 'ลูกชิ้นปิ้ง', 'ผัดผงกะหรี่', 'ข้าวสวย', 'ข้าวเปล่า', 'ชามะนาว', 'กะเพรากรอบ', 'หมี่กรอบ', 'ปลาบึก', 'ผัดกะหล่ำปลี', 'น้ำจิ้ม']

type Pattern = { dish?: Dish; key: string; script: 'thai' | 'latin' }
const PATTERNS: Pattern[] = [
  ...DISHES.flatMap((dish) => [dish.th, dish.name, ...dish.also].map((s): Pattern => {
    const th = thai(s)
    return th ? { dish, key: th, script: 'thai' } : { dish, key: latin(s), script: 'latin' }
  })),
  ...DECOYS.map((s): Pattern => ({ key: thai(s), script: 'thai' })),
].filter((x, i, all) => x.key.length > 2 && all.findIndex((y) => y.key === x.key) === i)

/** Best place in `hay` for `pat`, as [edit distance, start, end]. */
function locate(hay: string, pat: string): [number, number, number] {
  let cost = new Array<number>(hay.length + 1).fill(0), from = cost.map((_, j) => j)
  for (let i = 1; i <= pat.length; i++) {
    const c = [i], f = [0]
    for (let j = 1; j <= hay.length; j++) {
      const swap = cost[j - 1] + (hay[j - 1] === pat[i - 1] ? 0 : 1), skip = cost[j] + 1, extra = c[j - 1] + 1
      const best = Math.min(swap, skip, extra)
      c[j] = best
      f[j] = best === swap ? from[j - 1] : best === skip ? from[j] : f[j - 1]
    }
    cost = c; from = f
  }
  let end = 0
  for (let j = 1; j <= hay.length; j++) if (cost[j] < cost[end]) end = j
  return [cost[end], from[end], end]
}

export type Hit = { dish: Dish; /** False when the text only roughly matches. */ sure: boolean }
type Found = { p: Pattern; near: number; score: number; start: number; end: number }

function find(text: string, script: Pattern['script']): Found[] {
  const out: Found[] = []
  for (const p of PATTERNS) {
    const len = p.key.length
    if (p.script !== script || text.length < len - 1) continue
    const [dist, start, end] = locate(text, p.key)
    const near = 1 - dist / len
    if (near < (len < 6 ? 1 : len < 9 ? 0.85 : 0.8)) continue
    // Short Latin names such as "roti" also occur inside English words.
    if (script === 'latin' && ((start > 0 && text[start - 1] !== ' ') || (end < text.length && text[end] !== ' ' && text[end] !== 's'))) continue
    out.push({ p, near, score: near * 14 + Math.min(len, 16) * 0.6, start, end })
  }
  out.sort((a, b) => b.score - a.score)
  return out.filter((x, i) => !out.slice(0, i).some((y) => x.start < y.end && y.start < x.end))
}

type Word = { th: string; name: T; kind: 'main' | 'method' | 'taste' | 'filler'; has?: Allergen }
const w = (kind: Word['kind'], th: string, en: string, pl: string, has?: Allergen): Word[] => th.split('|').map((x) => ({ th: thai(x), name: [en, pl], kind, has }))
const WORDS: Word[] = [
  ...w('main', 'หมูกรอบ', 'crispy pork', 'chrupiący boczek'), ...w('main', 'หมูสับ', 'minced pork', 'mielona wieprzowina'), ...w('main', 'หมู', 'pork', 'wieprzowina'), ...w('main', 'ไก่', 'chicken', 'kurczak'),
  ...w('main', 'เนื้อ', 'beef', 'wołowina'), ...w('main', 'เป็ด', 'duck', 'kaczka'), ...w('main', 'กุ้ง', 'prawns', 'krewetki', 'C'), ...w('main', 'ปลาหมึก|หมึก', 'squid', 'kalmary', 'M'),
  ...w('main', 'ปลากะพง|กะพง', 'sea bass', 'barramundi', 'F'), ...w('main', 'เนื้ออ่อน', 'fish', 'ryba', 'F'), ...w('main', 'ปลา', 'fish', 'ryba', 'F'), ...w('main', 'ปูนิ่ม', 'soft-shell crab', 'krab miękkoskorupowy', 'C'), ...w('main', 'ปู', 'crab', 'krab', 'C'), ...w('main', 'หอยเชลล์', 'scallops', 'przegrzebki', 'M'), ...w('main', 'หอย', 'clams or mussels', 'małże', 'M'),
  ...w('main', 'ทะเล', 'seafood', 'owoce morza', 'C'), ...w('main', 'เต้าหู้', 'tofu', 'tofu', 'S'), ...w('main', 'ไข่ดาว', 'fried egg', 'jajko sadzone', 'E'), ...w('main', 'ไข่', 'egg', 'jajko', 'E'), ...w('main', 'ลูกชิ้น', 'meatballs', 'pulpety'), ...w('main', 'ไส้กรอก', 'sausage', 'kiełbasa'), ...w('main', 'แหนม', 'sour pork sausage', 'kwaśna kiełbasa'),
  ...w('main', 'ผักบุ้ง', 'morning glory', 'szpinak wodny'), ...w('main', 'คะน้า', 'Chinese kale', 'jarmuż chiński'), ...w('main', 'กะหล่ำปลี', 'cabbage', 'kapusta'), ...w('main', 'เห็ด', 'mushrooms', 'grzyby'), ...w('main', 'ผัก', 'vegetables', 'warzywa'), ...w('main', 'หน่อไม้', 'bamboo shoots', 'pędy bambusa'), ...w('main', 'มะเขือ', 'aubergine', 'bakłażan'), ...w('main', 'สะตอ', 'stink beans', 'fasola sator'), ...w('main', 'วุ้นเส้น', 'glass noodles', 'makaron sojowy'),
  ...w('main', 'เส้นเล็ก|เส้นใหญ่|เส้นหมี่|เส้น', 'rice noodles', 'makaron ryżowy'), ...w('main', 'บะหมี่|มาม่า', 'egg noodles', 'makaron jajeczny', 'G'), ...w('main', 'สปาเก็ตตี้', 'spaghetti', 'spaghetti', 'G'), ...w('main', 'ข้าว', 'rice', 'ryż'),
  ...w('method', 'ผัด', 'stir-fried', 'z woka'), ...w('method', 'ทอด', 'fried', 'smażone'), ...w('method', 'ชุบแป้ง', 'in batter', 'w cieście', 'G'), ...w('method', 'ต้มยำ', 'hot and sour', 'ostro-kwaśne'), ...w('method', 'ต้ม', 'boiled, soup', 'gotowane, zupa'), ...w('method', 'นึ่ง', 'steamed', 'na parze'), ...w('method', 'ย่าง|ปิ้ง|เผา', 'grilled', 'z grilla'), ...w('method', 'อบ', 'baked', 'zapiekane'), ...w('method', 'ลวก', 'blanched', 'blanszowane'), ...w('method', 'แกง', 'curry', 'curry'), ...w('method', 'ยำ', 'spicy salad', 'ostra sałatka'), ...w('method', 'ราด', 'with sauce on top', 'polane sosem'), ...w('method', 'คั่ว', 'dry-fried', 'smażone na sucho'), ...w('method', 'สด', 'fresh', 'świeże'),
  ...w('taste', 'กระเทียมพริกไทย', 'garlic and pepper', 'czosnek i pieprz'), ...w('taste', 'กระเทียม', 'garlic', 'czosnek'), ...w('taste', 'พริกไทยดำ', 'black pepper', 'czarny pieprz'), ...w('taste', 'พริกไทย', 'pepper', 'pieprz'), ...w('taste', 'พริกเผา', 'roasted chilli jam', 'pasta z prażonego chilli', 'C'), ...w('taste', 'พริกแกง', 'curry paste', 'pasta curry', 'C'), ...w('taste', 'พริกเกลือ', 'chilli and salt', 'chilli i sól'), ...w('taste', 'พริก', 'chilli', 'chilli'), ...w('taste', 'ผงกะหรี่', 'curry powder', 'curry w proszku'), ...w('taste', 'กะเพรา|กระเพรา', 'holy basil', 'bazylia azjatycka'), ...w('taste', 'โหระพา', 'Thai basil', 'bazylia tajska'),
  ...w('taste', 'มะนาว', 'lime', 'limonka'), ...w('taste', 'มะขาม', 'tamarind', 'tamaryndowiec'), ...w('taste', 'ขมิ้น', 'turmeric', 'kurkuma'), ...w('taste', 'ขิง', 'ginger', 'imbir'), ...w('taste', 'ตะไคร้', 'lemongrass', 'trawa cytrynowa'), ...w('taste', 'กะทิ', 'coconut milk', 'mleko kokosowe'), ...w('taste', 'เปรี้ยวหวาน', 'sweet and sour', 'słodko-kwaśne'), ...w('taste', 'น้ำมันหอย', 'oyster sauce', 'sos ostrygowy', 'M'), ...w('taste', 'น้ำปลา', 'fish sauce', 'sos rybny', 'F'), ...w('taste', 'ซีอิ๊ว', 'soy sauce', 'sos sojowy', 'S'), ...w('taste', 'กะปิ', 'shrimp paste', 'pasta krewetkowa', 'C'), ...w('taste', 'เค็ม', 'salted', 'solone'), ...w('taste', 'งา', 'sesame', 'sezam', 'Z'), ...w('taste', 'เม็ดมะม่วง', 'cashews', 'orzechy nerkowca', 'N'), ...w('taste', 'ถั่วลิสง', 'peanuts', 'orzeszki ziemne', 'P'),
  ...w('filler', 'หรือ|และ|ใส่|กับ|น้ำ|แห้ง|พิเศษ|ธรรมดา|จาน|บาท|ราดข้าว', '', ''),
].sort((a, b) => b.th.length - a.th.length)

/** Splits Thai text into known words. `share` says how much of it was understood. */
function read(text: string) {
  const words: Word[] = []
  let known = 0
  for (let i = 0; i < text.length;) {
    const x = WORDS.find((y) => text.startsWith(y.th, i))
    if (!x) { i++; continue }
    if (!words.some((y) => y.name[0] === x.name[0]) && x.kind !== 'filler') words.push(x)
    known += x.th.length
    i += x.th.length
  }
  return { words, share: text ? known / text.length : 0 }
}

export type Reading = {
  hits: Hit[]
  /** What the menu adds to the matched dish, e.g. "with prawns". */
  extra: Word[]
  /** Filled when no dish matched but the words themselves are clear. */
  guess: Word[]
}

export function readLine(line: string): Reading {
  const th = thai(line), la = latin(line)
  const found = th.length > 2 ? find(th, 'thai') : []
  const byThai = found.filter((x) => x.p.dish)
  const used = byThai.length ? byThai : la.length > 2 ? find(la, 'latin').filter((x) => x.p.dish) : []
  const hits: Hit[] = []
  for (const x of [...used].sort((a, b) => a.start - b.start)) if (!hits.some((h) => h.dish === x.p.dish)) hits.push({ dish: x.p.dish!, sure: x.near >= 0.9 })
  if (hits.length) {
    if (hits.length > 1 || !byThai.length) return { hits, extra: [], guess: [] }
    // Compared with the dish's own name, not the spelling that matched: "fried rice with prawns" must still say prawns.
    const inName = read(thai(hits[0].dish.th)).words
    const extra = read(th).words.filter((x) => x.kind === 'main' && !inName.some((y) => y.name[0] === x.name[0]))
    return { hits, extra, guess: [] }
  }
  const { words, share } = read(th)
  const clear = words.length > 1 && share >= 0.7 && words.some((x) => x.kind === 'main') && words.some((x) => x.kind !== 'main')
  return { hits, extra: [], guess: clear ? words : [] }
}
