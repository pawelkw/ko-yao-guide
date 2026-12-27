import model from '../data/tide.json' with { type: 'json' }

// Harmonic constants fitted to 15 months of hourly readings from the Ko Taphao Noi gauge
// (UHSLC station 148), about 30 km south-west of the islands.
// The lag and datum shift align it with published Ko Yao Noi predictions.
const LAG_H = 8 / 60
const DATUM = 0.87
const RAD = Math.PI / 180
const HOUR = 3_600_000

export function level(ms: number) {
  const h = (ms - model.epoch) / HOUR - LAG_H
  let v = model.mean - DATUM
  for (const [speed, a, b] of model.c) v += a * Math.cos(speed * h * RAD) + b * Math.sin(speed * h * RAD)
  return v
}

export type Extreme = { at: number; high: boolean; level: number }

export function extremes(from: number, to: number): Extreme[] {
  const step = 60_000
  const out: Extreme[] = []
  let a = level(from - step)
  let b = level(from)
  for (let t = from; t < to; t += step) {
    const c = level(t + step)
    if ((b > a && b >= c) || (b < a && b <= c)) out.push({ at: t, high: b > a, level: b })
    a = b
    b = c
  }
  return out
}
