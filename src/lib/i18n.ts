import { createContext } from 'preact'
import { useContext } from 'preact/hooks'

/** [English, Polish] */
export type T = readonly [string, string]
export type Lang = 'en' | 'pl'

export const LangContext = createContext<Lang>('pl')
export const pick = (t: T, lang: Lang) => t[lang === 'pl' ? 1 : 0]

export function useLang() {
  const lang = useContext(LangContext)
  return { lang, t: (en: string, pl: string) => (lang === 'pl' ? pl : en), p: (t: T) => pick(t, lang) }
}
