import { DIET_CARDS, NUMBERS, PHRASES, type Phrase } from './guide.ts'
import { DISHES } from './dishes.ts'

export type Voice = 'f' | 'm'

// Women use a different spelling and tone of the particle in questions.
const PARTICLE = { f: ['ค่ะ', 'คะ'], m: ['ครับ', 'ครับ'] } as const
export const phraseThai = (x: Phrase, v: Voice) => x.th.replace('{k}', PARTICLE[v][x.m[0].endsWith('?') ? 1 : 0])

const slug = (s: string) => s.replace('{k}', '').trim().toLowerCase().replace(/\W+/g, '-')
export const phraseClip = (x: Phrase, v: Voice) => `${v}/say/${slug(x.en)}`
export const cardClip = (x: (typeof DIET_CARDS)[number], v: Voice) => `${v}/card/${slug(x.title[0])}`
export const dishClip = (id: string) => `f/dish/${id}`
export const numberClip = (n: string) => `f/number/${n}`

/** Everything that needs a recording, by clip name. Read by scripts/voice.mjs and the tests, not by the app. */
export const recordings = (): [string, string][] => [
  ...(['f', 'm'] as const).flatMap((v) => [
    ...PHRASES.flatMap((g) => g.list).map((x): [string, string] => [phraseClip(x, v), phraseThai(x, v)]),
    ...DIET_CARDS.map((x): [string, string] => [cardClip(x, v), x.th]),
  ]),
  ...NUMBERS.map(([n, , , th]): [string, string] => [numberClip(n), th]),
  ...DISHES.map((x): [string, string] => [dishClip(x.id), x.th]),
]
