import kerangka from '../../../data/kerangka.json' with { type: 'json' }
import { type Degrees, degrees, meters, type WorldMeters, type WorldPosition, worldPosition } from './frame.ts'

/*
 * Transverse Mercator lokal berpusat di Ka'bah, deret Krüger sampai n^4 (Karney 2011).
 * pipeline/geo/crs.py menghitung hal yang sama dengan PROJ, jadi keduanya saling memeriksa.
 */

// Elipsoid WGS84
const A = 6378137
const F = 1 / 298.257223563
const E = Math.sqrt(F * (2 - F))
const N = F / (2 - F)
/** Jari-jari penyearah: keliling meridian dibagi 2 pi. */
const R = (A / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64)

const ALFA = [
  N / 2 - (2 * N ** 2) / 3 + (5 * N ** 3) / 16 + (41 * N ** 4) / 180,
  (13 * N ** 2) / 48 - (3 * N ** 3) / 5 + (557 * N ** 4) / 1440,
  (61 * N ** 3) / 240 - (103 * N ** 4) / 140,
  (49561 * N ** 4) / 161280,
]
const BETA = [
  N / 2 - (2 * N ** 2) / 3 + (37 * N ** 3) / 96 - N ** 4 / 360,
  N ** 2 / 48 + N ** 3 / 15 - (437 * N ** 4) / 1440,
  (17 * N ** 3) / 480 - (37 * N ** 4) / 840,
  (4397 * N ** 4) / 161280,
]

const rad = (d: number) => (d * Math.PI) / 180
const der = (r: number) => (r * 180) / Math.PI

/** Tangen lintang geodetik menjadi tangen lintang konformal. */
function konformal(tau: number): number {
  const sigma = Math.sinh(E * Math.atanh((E * tau) / Math.hypot(1, tau)))
  return tau * Math.hypot(1, sigma) - sigma * Math.hypot(1, tau)
}

/** Kebalikan `konformal`, iterasi Newton. */
function geodetik(tauKonformal: number): number {
  let tau = tauKonformal / (1 - E ** 2)
  for (let i = 0; i < 5; i++) {
    const t = konformal(tau)
    const langkah =
      (((tauKonformal - t) / Math.hypot(1, t)) * (1 + (1 - E ** 2) * tau ** 2)) /
      ((1 - E ** 2) * Math.hypot(1, tau))
    tau += langkah
    if (Math.abs(langkah) < 1e-15) break
  }
  return tau
}

function maju(lat: number, bujurRelatif: number) {
  const tau = konformal(Math.tan(lat))
  const xi = Math.atan2(tau, Math.cos(bujurRelatif))
  const eta = Math.asinh(Math.sin(bujurRelatif) / Math.hypot(tau, Math.cos(bujurRelatif)))
  let [utara, timur] = [xi, eta]
  for (const [i, a] of ALFA.entries()) {
    const k = 2 * (i + 1)
    utara += a * Math.sin(k * xi) * Math.cosh(k * eta)
    timur += a * Math.cos(k * xi) * Math.sinh(k * eta)
  }
  return { utara: R * utara, timur: R * timur }
}

const UTARA_ASAL = maju(rad(kerangka.lat_0), 0).utara

/** `h` adalah tinggi di atas lantai Mataf. Untuk elevasi DEM pakai `elevationToWorldY` lebih dulu. */
export function lonLatToWorld(lon: Degrees, lat: Degrees, h: WorldMeters = meters(0)): WorldPosition {
  const { utara, timur } = maju(rad(lat), rad(lon - kerangka.lon_0))
  return worldPosition(timur, h, UTARA_ASAL - utara)
}

export function worldToLonLat(posisi: WorldPosition): { lon: Degrees; lat: Degrees; h: WorldMeters } {
  const xi = (UTARA_ASAL - posisi.z) / R
  const eta = posisi.x / R
  let [xiKonformal, etaKonformal] = [xi, eta]
  for (const [i, b] of BETA.entries()) {
    const k = 2 * (i + 1)
    xiKonformal -= b * Math.sin(k * xi) * Math.cosh(k * eta)
    etaKonformal -= b * Math.cos(k * xi) * Math.sinh(k * eta)
  }
  const tau = geodetik(Math.sin(xiKonformal) / Math.hypot(Math.sinh(etaKonformal), Math.cos(xiKonformal)))
  const bujurRelatif = Math.atan2(Math.sinh(etaKonformal), Math.cos(xiKonformal))
  return { lon: degrees(kerangka.lon_0 + der(bujurRelatif)), lat: degrees(der(Math.atan(tau))), h: posisi.y }
}

/** Elevasi lantai Mataf di datum EGM2008. `null` sampai PRD-07 mengisinya di data/kerangka.json. */
export const MATAF_ELEVATION_M: number | null = kerangka.mataf_elevasi_m

/** Mengubah elevasi EGM2008 dari DEM menjadi y dunia. */
export function elevationToWorldY(elevasi: number, mataf = MATAF_ELEVATION_M): WorldMeters {
  if (mataf === null) throw new Error('mataf_elevasi_m di data/kerangka.json belum diisi (PRD-07)')
  return meters(elevasi - mataf)
}
