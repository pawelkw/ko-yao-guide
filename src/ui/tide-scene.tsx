import { useMemo } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { useLang } from '../lib/i18n.ts'
import { clock, dayStart } from '../lib/time.ts'
import { extremes, level } from '../lib/tide.ts'
import { sun } from '../lib/sun.ts'
import type { LatLon } from '../lib/geo.ts'

const W = 390
const H = 330
const DAY = 86_400_000
const y = (v: number) => 288 - v * 30

/** A day of real tide drawn as the sea, with a longtail floating at the current time and water level. */
export function TideScene({ day, at, place, children }: { day: string; at: number; place: LatLon; children: ComponentChildren }) {
  const { t } = useLang()
  const start = dayStart(day)
  const { sea, marks, rise, set } = useMemo(() => {
    const pts = Array.from({ length: 97 }, (_, i) => `${((i / 96) * W).toFixed(1)},${y(level(start + (i / 96) * DAY)).toFixed(1)}`)
    return { sea: `M${pts.join('L')}`, marks: extremes(start, start + DAY), ...sun(start, place.lat, place.lon) }
  }, [day, place.lat])
  const x = (ms: number) => ((ms - start) / DAY) * W
  const bx = Math.min(W - 24, Math.max(24, x(at)))
  const by = y(level(at))
  const slope = (Math.atan2(y(level(at + 1_200_000)) - y(level(at - 1_200_000)), (2_400_000 / DAY) * W) * 180) / Math.PI
  const light = at < rise - 2_400_000 || at > set + 2_400_000 ? 'night' : at < rise + 2_700_000 ? 'dawn' : at > set - 3_600_000 ? 'dusk' : 'day'
  const next = marks.find((m) => m.at > at)

  return (
    <section class={`scene ${light}`}>
      <div class="scene-text">{children}</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <path class="far" d="M0 222 V178 C8 150 24 146 34 170 C40 182 48 184 54 176 C62 128 84 118 96 150 C102 170 106 186 116 194 L152 200 C160 184 172 184 180 198 L250 204 C256 160 268 134 288 138 C304 142 308 176 318 186 C324 170 340 160 352 172 C362 182 372 176 390 184 V330 H0Z" />
        <path class="near" d="M212 232 C216 196 222 172 238 170 C254 170 258 200 264 214 C272 206 282 208 290 222 L306 330 H200Z" />
        <path class="sea" d={`${sea}L${W},${H}L0,${H}Z`} />
        <path class="line" d={sea} />
        <g transform={`translate(${bx} ${by}) rotate(${slope * 0.5})`}>
          <path class="hull" d="M-24 -5 C-14 3 8 3 25 -17 C23 -1 14 7 2 7 H-13 C-20 7 -23 2 -24 -5Z" />
          <path class="roof" d="M-13 -13 H5" /><path class="post" d="M-11 -13 V-2 M3 -13 V-1" />
          <path class="r1" d="M21.500 -12 l6 5" /><path class="r2" d="M20 -9.500 l5 7" /><path class="r3" d="M18 -7.500 l3 8" />
        </g>
      </svg>
      <ol class="marks">
        {marks.map((m) => (
          <li key={m.at} class={m === next ? 'next' : ''} style={{ left: `${Math.min(89, Math.max(11, (x(m.at) / W) * 100))}%` }}>
            <b>{clock(m.at)}</b>{m.high ? t('high', 'przypływ') : t('low', 'odpływ')}
          </li>
        ))}
      </ol>
    </section>
  )
}
