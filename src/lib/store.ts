import { useEffect, useState } from 'preact/hooks'

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private browsing can refuse storage. The app still works for this visit.
  }
}

export function useStored<T>(key: string, fallback: T) {
  const [value, set] = useState<T>(() => load(key, fallback))
  return [value, (v: T) => { set(v); save(key, v) }] as const
}

export function useTick(ms: number) {
  const [, set] = useState(0)
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms)
    const wake = () => document.visibilityState === 'visible' && set((n) => n + 1)
    document.addEventListener('visibilitychange', wake)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', wake) }
  }, [ms])
}
