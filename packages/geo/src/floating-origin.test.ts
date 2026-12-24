import { expect, test } from 'vitest'
import berkas from '../../../data/vektor-uji-crs.json' with { type: 'json' }
import { distance, FloatingOrigin, worldPosition } from './index.ts'

/** Titik terjauh di cakupan, lebih berat daripada Arafah. */
const sudut = berkas.vektor.find((v) => v.id === 'cakupan_timur_laut')
if (!sudut) throw new Error('vektor cakupan_timur_laut tidak ada')
const KUBUS = worldPosition(sudut.x, 0, sudut.z)

/** 1080 piksel tinggi, bidang pandang 60 derajat, sejauh 1 m. */
const PIKSEL_PER_METER = 1080 / (2 * Math.tan(Math.PI / 6))

test('origin tetap di dalam ambang dan pindah di luarnya', () => {
  const o = new FloatingOrigin()
  expect(o.update(worldPosition(2000, 0, 0))).toBe(false)
  expect(o.update(worldPosition(2000.4, 0, 0))).toBe(true)
  expect(o.origin).toEqual({ x: 2000, y: 0, z: 0 })
  expect(o.update(worldPosition(2500, 0, 0))).toBe(false)
})

test('posisi logis tidak berubah saat origin pindah', () => {
  const o = new FloatingOrigin()
  o.update(KUBUS)
  expect(distance(o.toWorld(o.toLocal(KUBUS)), KUBUS)).toBeLessThan(1e-9)
})

/** Galat layar bila GPU menghitung (kubus - kamera) dengan posisi float32 lebih dulu. */
function galatPiksel(geser: (p: typeof KUBUS) => { x: number; y: number; z: number }): number {
  let terburuk = 0
  for (let i = 0; i < 500; i++) {
    const kamera = worldPosition(KUBUS.x + i * 0.00037, 0, KUBUS.z + 1 + i * 0.00053)
    const [a, b] = [geser(KUBUS), geser(kamera)]
    for (const s of ['x', 'z'] as const) {
      const gpu = Math.fround(Math.fround(a[s]) - Math.fround(b[s]))
      terburuk = Math.max(terburuk, Math.abs(gpu - (KUBUS[s] - kamera[s])) * PIKSEL_PER_METER)
    }
  }
  return terburuk
}

test('AC-03.3: galat di bawah 0,5 piksel, juga saat origin hampir 2 km dari kamera', () => {
  const dekat = new FloatingOrigin()
  dekat.update(KUBUS)
  const jauh = new FloatingOrigin()
  jauh.update(worldPosition(KUBUS.x - 1410, 0, KUBUS.z - 1410))
  expect(jauh.update(KUBUS)).toBe(false)
  expect(galatPiksel((p) => dekat.toLocal(p))).toBeLessThan(0.01)
  expect(galatPiksel((p) => jauh.toLocal(p))).toBeLessThan(0.5)
})

test('tanpa origin mengambang galatnya melewati batas, jadi tes di atas bermakna', () => {
  expect(galatPiksel((p) => p)).toBeGreaterThan(0.5)
})
