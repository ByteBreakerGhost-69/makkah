import { bearing, degrees, distance, lonLatToWorld, meters, type WorldPosition, worldPosition, worldToLonLat } from '@makkah/geo'

export type Mode = 'jalan' | 'terbang' | 'orbit'

/** Posisi mata di dunia. `arah` 0 utara searah jarum jam, `sudut` positif ke atas, keduanya derajat. */
export interface Pose {
  x: number
  y: number
  z: number
  arah: number
  sudut: number
  mode: Mode
}

export const TINGGI_MATA = 1.6

export const putar = (d: number) => ((d % 360) + 360) % 360
/** Selisih arah terpendek, -180 sampai 180. */
export const selisihArah = (dari: number, ke: number) => putar(ke - dari + 180) - 180

/** Pose yang memandang satu titik. */
export function memandang(dari: WorldPosition, ke: WorldPosition, mode: Mode): Pose {
  const datar = Math.hypot(ke.x - dari.x, ke.z - dari.z)
  return {
    x: dari.x,
    y: dari.y,
    z: dari.z,
    arah: bearing(dari, ke),
    sudut: (Math.atan2(ke.y - dari.y, datar) * 180) / Math.PI,
    mode,
  }
}

const MODE: readonly Mode[] = ['jalan', 'terbang', 'orbit']

/** `@lon,lat,tinggi,arah,sudut,mode`, bagian dari hash URL. */
export function keUrl(p: Pose): string {
  const { lon, lat, h } = worldToLonLat(worldPosition(p.x, p.y, p.z))
  // Tujuh desimal derajat kira-kira 1 cm.
  return `@${lon.toFixed(7)},${lat.toFixed(7)},${h.toFixed(2)},${putar(p.arah).toFixed(2)},${p.sudut.toFixed(2)},${p.mode}`
}

export function dariUrl(hash: string): Pose | undefined {
  const cocok = /@(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(\w+)/.exec(hash)
  if (!cocok) return undefined
  const [lon, lat, h, arah, sudut] = cocok.slice(1, 6).map(Number) as [number, number, number, number, number]
  const mode = MODE.find((m) => m === cocok[6])
  if (!mode || [lon, lat, h, arah, sudut].some((n) => !Number.isFinite(n))) return undefined
  // Di luar cakupan kota tidak ada yang bisa dilihat.
  if (lon < 39.69 || lon > 40.03 || lat < 21.26 || lat > 21.56) return undefined
  const p = lonLatToWorld(degrees(lon), degrees(lat), meters(h))
  return { x: p.x, y: p.y, z: p.z, arah: putar(arah), sudut: Math.max(-89, Math.min(89, sudut)), mode }
}

export const jarakPose = (a: Pose, b: Pose) =>
  distance(worldPosition(a.x, a.y, a.z), worldPosition(b.x, b.y, b.z))
