import { useEffect, useState } from 'preact/hooks'

/** voice.bin: length of the index (uint32, little endian), the index as JSON, then the MP3 clips one after another. */
export type VoiceIndex = Record<string, [at: number, size: number, thai: string]>
export function readVoice(buf: ArrayBuffer): { index: VoiceIndex; start: number } {
  const size = new DataView(buf).getUint32(0, true)
  return { index: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size))), start: 4 + size }
}

type Find = (clip: string) => Blob
let loading: Promise<Find> | undefined
// One file instead of hundreds: the phone saves it in one request, and Safari needs no range requests from the service worker.
const load = () => (loading ??= fetch('./voice.bin').then(async (res) => {
  if (!res.ok) throw new Error(`voice.bin: ${res.status}`)
  const buf = await res.arrayBuffer()
  const { index, start } = readVoice(buf)
  return (clip: string) => {
    const at = index[clip]
    if (!at) throw new Error(`No recording: ${clip}`)
    return new Blob([new Uint8Array(buf, start + at[0], at[1])], { type: 'audio/mpeg' })
  }
}).catch((e: unknown) => { loading = undefined; throw e }))

const SLOW = 0.7
export type Saying = { clip: string; slow: boolean; failed?: boolean }
let now: Saying | undefined
let player: HTMLAudioElement | undefined
let url = ''
const watchers = new Set<(s: Saying | undefined) => void>()
const tell = (s: Saying | undefined) => { now = s; watchers.forEach((w) => w(s)) }

export function hush() {
  player?.pause()
  if (now) tell(undefined)
}

/** `own` is a recording that came with the encrypted itinerary, as base64. */
export async function speak(clip: string, slow = false, own?: string) {
  if (now && !now.failed && now.clip === clip && now.slow === slow) return hush()
  hush()
  const mine: Saying = { clip, slow }
  tell(mine)
  try {
    const blob = own ? new Blob([Uint8Array.from(atob(own), (c) => c.charCodeAt(0))], { type: 'audio/mpeg' }) : (await load())(clip)
    if (now !== mine) return
    URL.revokeObjectURL(url)
    url = URL.createObjectURL(blob)
    player ??= new Audio()
    player.onended = () => tell(undefined)
    player.src = url
    player.defaultPlaybackRate = player.playbackRate = slow ? SLOW : 1
    await player.play()
  } catch {
    // Stopping or switching clips also rejects play(); only the current one can have failed.
    if (now === mine) tell({ ...mine, failed: true })
  }
}

export function useSaying() {
  const [s, set] = useState(now)
  useEffect(() => {
    watchers.add(set)
    // iOS plays only right after a tap, so the recordings must be at hand before it.
    void load().catch(() => undefined)
    return () => { watchers.delete(set) }
  }, [])
  return s
}
