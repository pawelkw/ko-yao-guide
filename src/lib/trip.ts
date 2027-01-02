import type { T } from './i18n.ts'
import { setPlaces, type AreaId, type Place } from '../data/places.ts'

export type Flight = { no: string; from: string; to: string; dep: string; arr: string; depTz: string; arrTz: string; terminal: string; note: T }
export type Stay = { id: string; area: AreaId; name: string; th: string; addr: string; addrTh: string; lat: number; lon: number; phone: string; from: string; to: string; note: T; /** Recording of the driver card, MP3 in base64. */ audio?: string }
export type Transfer = { id: string; date: string; title: T; duration: T; price: T; times?: string[]; timesNote?: T; steps: T[] }
export type TripDay = { date: string; area?: AreaId; /** Only on travel days. */ title?: T; note?: T; /** Suggested place names, never planned by default. */ rec?: string[] }
export type Trip = { v: 1; start: string; end: string; arrival: string; baggageKg: number; flights: Flight[]; stays: Stay[]; transfers: Transfer[]; days: TripDay[]; places: Place[] }

type Sealed = { v: 1; iter: number; salt: string; iv: string; data: string }

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const tidyPassphrase = (s: string) => s.trim().toLowerCase().split(/[\s\-\u2010-\u2015]+/).filter(Boolean).join('-')

const sealed = async (): Promise<Sealed> => {
  const res = await fetch('./trip.sealed.json')
  if (!res.ok) throw new Error('missing')
  return res.json()
}

async function open(box: Sealed, key: CryptoKey): Promise<Trip> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, key, bytes(box.data))
  const trip: Trip = JSON.parse(new TextDecoder().decode(plain))
  setPlaces(trip.places)
  return trip
}

function keyStore<R>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<R>): Promise<R> {
  return new Promise((ok, fail) => {
    const req = indexedDB.open('trip', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('keys')
    req.onerror = () => fail(req.error)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction('keys', mode)
      const r = run(tx.objectStore('keys'))
      tx.oncomplete = () => { db.close(); ok(r.result) }
      tx.onerror = () => { db.close(); fail(tx.error) }
    }
  })
}

export async function unlock(passphrase: string): Promise<Trip | null> {
  const box = await sealed()
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(tidyPassphrase(passphrase)), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(box.salt), iterations: box.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  let trip: Trip
  try {
    trip = await open(box, key)
  } catch {
    return null
  }
  // Only the non-extractable key is stored, so neither passphrase nor itinerary sits on the phone in plain text.
  await keyStore('readwrite', (s) => s.put(key, 'trip')).catch(() => undefined)
  return trip
}

export async function reopen(): Promise<Trip | null> {
  try {
    const key = (await keyStore('readonly', (s) => s.get('trip'))) as CryptoKey | undefined
    return key ? await open(await sealed(), key) : null
  } catch {
    return null
  }
}

export const lock = () => { setPlaces([]); return keyStore('readwrite', (s) => s.delete('trip')) }
