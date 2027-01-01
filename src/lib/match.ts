import type { T } from './i18n.ts'
import type { Slice } from './ocr.ts'
import { DISHES, type Allergen, type Dish } from '../data/dishes.ts'

// Tone marks are tiny on a menu photo and often misread, while dish names stay distinct without them.
const thai = (s: string) => s.normalize('NFC').replace(/ํา/g, 'ำ').replace(/[^ก-ฮะ-ฺเ-ๆ]/g, '').replace(/[็-๎]/g, '')
const latin = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim()

/** There is no standard English spelling of Thai, so "kra pao", "krapow" and "gaprao" are reduced to one form, by sound. */
const sound = (word: string) => word.replace(/([kptc])h/g, '$1').replace(/g(?!$)/g, 'k').replace(/ee|ie/g, 'i').replace(/oo|ou/g, 'U').replace(/u(?!$)/g, 'a').replace(/U/g, 'u').replace(/aw|ow|au$|aa$/g, 'ao')
  .replace(/([kptb])r/g, '$1').replace(/([aeiou])[rh](?![aeiou])/g, '$1').replace(/y$/, 'i').replace(/(.)\1+/g, '$1')

/** Words that look like a dish but are an ingredient or something not in the list. They win over a weaker dish match. */
const DECOYS = ['sweet and sour sauce', 'sweet sour sauce', 'mixed vegetables with', 'with mixed vegetables', 'and mixed vegetables', 'with cashew nut', 'and cashew nut', 'yellow curry', 'red curry paste', 'red curry sauce', 'coconut red curry', 'น้ำพริกเผา', 'หมูกรอบ', 'ต้มขาหมู', 'ผัดพริก', 'ผัดพริกสด', 'ผัดเขียวหวาน', 'กระเพาะปลา', 'ผัดพริกหยวก', 'ไข่ดาว', 'ไข่ต้ม', 'น้ำเปล่า', 'น้ำแข็ง', 'น้ำปลาพริก', 'ลูกชิ้นปิ้ง', 'ผัดผงกะหรี่', 'ข้าวสวย', 'ข้าวเปล่า', 'ชามะนาว', 'กะเพรากรอบ', 'หมี่กรอบ', 'ปลาบึก', 'ผัดกะหล่ำปลี', 'น้ำจิ้ม', 'ลูกชิ้นหมูปิ้ง', 'ใส่ปลาร้า', 'ปลาบู่', 'ปลาเก๋า', 'ปลาเต๋าเต้ย', 'ปลากะพง', 'ปลากระพง', 'ปลาทูต้มเค็ม', 'ปลาดุก', 'ปลาทับทิม', 'ปลาช่อน', 'ปลาคัง', 'ปลานิล', 'ปลาสลิด']

type Pattern = { dish?: Dish; key: string; /** English letters only: the same by sound, without spaces. */ sound?: string }
const pattern = (s: string, dish?: Dish): Pattern => thai(s) ? { dish, key: thai(s) } : { dish, key: latin(s), sound: latin(s).split(' ').map(sound).join('') }
const PATTERNS = [...DISHES.flatMap((d) => [d.th, d.name, ...d.also].map((s) => pattern(s, d))), ...DECOYS.map((s) => pattern(s))]
  .filter((x, i, all) => x.key.length > 2 && all.findIndex((y) => y.key === x.key) === i)
const THAI = PATTERNS.filter((x) => x.sound === undefined), LATIN = PATTERNS.filter((x) => x.sound !== undefined)

/** Cost of a completely wrong letter, in units of -log(probability). */
const WRONG = 10
const cost = (p: number) => Math.min(1, -Math.log(Math.max(p, 1e-9)) / WRONG)
const BASE = 0xe00, LETTERS = 128
/** One slice of a line: the cost (0 to 1) of reading it as each Thai letter, or as no letter at all. */
type Step = { as: Float32Array; none: number }

function steps(line: Slice[]): Step[] {
  const out: Step[] = []
  for (const slice of line) {
    const p = new Float32Array(LETTERS)
    let letters = 0
    for (const [c, q] of slice) for (const x of thai(c)) { p[x.charCodeAt(0) - BASE] += q; letters += q }
    // Most slices are gaps and change nothing.
    if (letters > 0.02) out.push({ as: p.map(cost), none: cost(1 - letters) })
  }
  return out
}

/** Best place in `line` for `pat`, as [cost, start, end]. A wrong, missing or extra letter costs up to 1, less when the reader was unsure. */
function locate(line: Step[], pat: string): [number, number, number] {
  let prev = new Float64Array(line.length + 1), from = Array.from(prev, (_, j) => j)
  for (let i = 1; i <= pat.length; i++) {
    const now = new Float64Array(line.length + 1), f = [0], letter = pat.charCodeAt(i - 1) - BASE
    now[0] = i
    for (let j = 1; j <= line.length; j++) {
      const { as, none } = line[j - 1]
      const read = prev[j - 1] + as[letter], missing = prev[j] + 1, extra = now[j - 1] + Math.min(none, as[letter])
      const best = Math.min(read, missing, extra)
      now[j] = best
      f[j] = best === read ? from[j - 1] : best === missing ? from[j] : f[j - 1]
    }
    prev = now; from = f
  }
  let end = 0
  for (let j = 1; j <= line.length; j++) if (prev[j] < prev[end]) end = j
  return [prev[end], from[end], end]
}

/** The same for English letters, on plain text. */
function locateText(hay: string, pat: string): [number, number, number] {
  let dist = new Array<number>(hay.length + 1).fill(0), from = dist.map((_, j) => j)
  for (let i = 1; i <= pat.length; i++) {
    const c = [i], f = [0]
    for (let j = 1; j <= hay.length; j++) {
      const swap = dist[j - 1] + (hay[j - 1] === pat[i - 1] ? 0 : 1), skip = dist[j] + 1, extra = c[j - 1] + 1
      const best = Math.min(swap, skip, extra)
      c[j] = best
      f[j] = best === swap ? from[j - 1] : best === skip ? from[j] : f[j - 1]
    }
    dist = c; from = f
  }
  let end = 0
  for (let j = 1; j <= hay.length; j++) if (dist[j] < dist[end]) end = j
  return [dist[end], from[end], end]
}

export type Hit = { dish: Dish; /** False when the text only roughly matches. */ sure: boolean }
type Found = { p: Pattern; near: number; score: number; start: number; end: number }

const enough = (near: number, len: number) => near >= (len < 6 ? 0.9 : len < 9 ? 0.86 : 0.82)
const score = (near: number, len: number) => near * 14 + Math.min(len, 24) * 0.6

/** Strongest matches first, without overlaps. */
const pick = (all: Found[]) => all.sort((a, b) => b.score - a.score).filter((x, i) => !all.slice(0, i).some((y) => x.start < y.end && y.start < x.end))

function findThai(line: Step[]): Found[] {
  return pick(THAI.flatMap((p) => {
    const len = p.key.length, [dist, start, end] = locate(line, p.key), near = 1 - dist / len
    return enough(near, len) ? [{ p, near, score: score(near, len), start, end }] : []
  }))
}

function findLatin(text: string): Found[] {
  const words = text.split(' ')
  /** `start` and `end` of a match, as word numbers. Nothing when it is inside a word: "roti" also occurs in English ones. */
  const look = (parts: string[], gap: string, key: string) => {
    const hay = parts.join(gap), len = key.length
    if (hay.length < len - 1) return
    const [dist, from, to] = locateText(hay, key), near = 1 - dist / len
    if (!enough(near, len)) return
    let at = 0, start = -1, end = -1
    parts.forEach((part, i) => {
      if (at === from) start = i
      at += part.length
      if (at === to || (at === to + 1 && part.endsWith('s'))) end = i + 1
      at += gap.length
    })
    return start >= 0 && end > start ? { near, score: score(near, len), start, end } : undefined
  }
  const sounds = words.map(sound)
  return pick(LATIN.flatMap((p) => {
    const plain = look(words, ' ', p.key), spoken = look(sounds, '', p.sound!)
    const best = plain && spoken ? (plain.score >= spoken.score ? plain : spoken) : plain ?? spoken
    return best ? [{ p, ...best }] : []
  }))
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

/** `slices` are the reader's probabilities; without them the text is taken as certain. */
export function readLine(line: string, slices: Slice[] = [...line].map((c) => [[c, 1]])): Reading {
  const th = thai(line), la = latin(line)
  const found = th.length > 2 ? findThai(steps(slices)) : []
  const byThai = found.filter((x) => x.p.dish)
  const used = byThai.length ? byThai : la.length > 2 ? findLatin(la).filter((x) => x.p.dish) : []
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
