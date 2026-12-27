const RAD = Math.PI / 180
const DAY = 86_400_000

/** Sunrise and sunset to within a couple of minutes. Not valid near the poles. */
export function sun(dayStartMs: number, lat: number, lon: number) {
  const n = Math.round((dayStartMs + DAY / 2) / DAY - 10957.5 + 0.0008)
  const noon = n - lon / 360
  const m = (357.5291 + 0.98560028 * noon) % 360
  const c = 1.9148 * Math.sin(m * RAD) + 0.02 * Math.sin(2 * m * RAD) + 0.0003 * Math.sin(3 * m * RAD)
  const l = (m + c + 180 + 102.9372) % 360
  const transit = 10957.5 + noon + 0.0053 * Math.sin(m * RAD) - 0.0069 * Math.sin(2 * l * RAD)
  const dec = Math.asin(Math.sin(l * RAD) * Math.sin(23.4397 * RAD))
  const w = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec))) / RAD
  return { rise: (transit - w / 360) * DAY, set: (transit + w / 360) * DAY }
}
