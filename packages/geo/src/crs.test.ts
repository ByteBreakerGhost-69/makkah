import { expect, test } from 'vitest'
import kerangka from '../../../data/kerangka.json' with { type: 'json' }
import berkas from '../../../data/vektor-uji-crs.json' with { type: 'json' }
import { bearing, degrees, distance, elevationToWorldY, lonLatToWorld, meters, worldPosition, worldToLonLat } from './index.ts'

/** Pembangkit acak berbenih (mulberry32). */
function acak(benih: number) {
  let a = benih
  return (min: number, maks: number) => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return min + (((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * (maks - min)
  }
}

test('AC-03.1: proyeksi sama dengan berkas vektor', () => {
  expect(kerangka.proyeksi).toBe(berkas.proyeksi)
  expect(kerangka.proyeksi).toContain(`+lat_0=${kerangka.lat_0} +lon_0=${kerangka.lon_0} `)
})

test.each(berkas.vektor)('AC-03.1: vektor uji $id dalam 1 cm', ({ lon, lat, x, z }) => {
  const p = lonLatToWorld(degrees(lon), degrees(lat))
  expect(Math.abs(p.x - x)).toBeLessThan(berkas.toleransi_m)
  expect(Math.abs(p.z - z)).toBeLessThan(berkas.toleransi_m)
})

test('AC-03.2: bolak-balik 10.000 titik acak di bawah 1 mm', () => {
  const r = acak(3)
  let terburuk = 0
  for (let i = 0; i < 10_000; i++) {
    const awal = lonLatToWorld(degrees(r(39.7, 40.02)), degrees(r(21.3, 21.52)), meters(r(-50, 700)))
    const { lon, lat, h } = worldToLonLat(awal)
    terburuk = Math.max(terburuk, distance(awal, lonLatToWorld(lon, lat, h)))
  }
  expect(terburuk).toBeLessThan(1e-3)
})

test('sumbu: timur = +x, atas = +y, utara = -z', () => {
  const { lon_0, lat_0 } = kerangka
  const pusat = lonLatToWorld(degrees(lon_0), degrees(lat_0))
  const timur = lonLatToWorld(degrees(lon_0 + 0.001), degrees(lat_0))
  const utara = lonLatToWorld(degrees(lon_0), degrees(lat_0 + 0.001), meters(5))
  expect(distance(pusat, worldPosition(0, 0, 0))).toBeLessThan(1e-6)
  expect(bearing(pusat, timur)).toBeCloseTo(90, 2)
  expect(bearing(pusat, utara)).toBeCloseTo(0, 6)
  expect(bearing(pusat, worldPosition(-1, 0, 0))).toBe(270)
  expect(utara.y).toBe(5)
})

test('elevasi menolak bila lantai Mataf belum diisi', () => {
  expect(() => elevationToWorldY(300, null)).toThrow('PRD-07')
  expect(elevationToWorldY(310, 300)).toBe(10)
})

test('merek satuan mencegah derajat dan meter tertukar', () => {
  // @ts-expect-error meter tidak boleh dipakai sebagai derajat
  lonLatToWorld(meters(39.8), degrees(21.4))
  // @ts-expect-error angka tanpa satuan ditolak
  lonLatToWorld(39.8, 21.4)
})
