import { expect, test } from 'vitest'
import { BoxGeometry, Mesh, PlaneGeometry } from 'three'
import { worldPosition } from '@makkah/geo'
import { Halangan } from './halangan.ts'
import { KisiTinggi } from './tanah.ts'

const N = 200
const SEL = 0.4

/** Ruang 80 x 80 m berpusat di 0,0 dengan satu dinding tegak lurus di x = 5 dan celah 2 m di z = 0. */
function ruang() {
  const isi = new ArrayBuffer(20 + (N * N) / 8)
  const v = new DataView(isi)
  v.setUint32(0, 0x474c_4148, true)
  v.setUint32(4, N, true)
  v.setFloat32(8, SEL, true)
  v.setFloat32(12, -40, true)
  v.setFloat32(16, -40, true)
  const bit = new Uint8Array(isi, 20)
  const kolom = Math.floor((5 + 40) / SEL)
  for (let b = 0; b < N; b++) {
    const z = -40 + (b + 0.5) * SEL
    if (Math.abs(z) < 1) continue
    const i = b * N + kolom
    bit[i >> 3]! |= 1 << (i & 7)
  }
  return new Halangan(isi)
}

test('dinding menahan badan, tapi celah 2 m bisa dilewati', () => {
  const h = ruang()
  expect(h.geser(0, 12, 10, 12, 0.28).x).toBeLessThan(5)
  expect(h.geser(0, 0, 10, 0, 0.28).x).toBeCloseTo(10, 5)
})

test('menabrak miring menyusuri dinding, bukan berhenti', () => {
  const p = ruang().geser(3, 10, 9, 20, 0.28)
  expect(p.x).toBeLessThan(5)
  expect(p.z).toBeGreaterThan(13)
})

test('langkah besar tidak menembus dinding', () => {
  expect(ruang().geser(-30, 15, 30, 15, 0.28).x).toBeLessThan(5)
})

test('muncul di dalam dinding dikeluarkan ke titik bebas terdekat', () => {
  const h = ruang()
  const p = h.keluar(5.05, 20, 0.28)
  expect(h.bentur(p.x, p.z, 0.28)).toBe(false)
  expect(Math.hypot(p.x - 5.05, p.z - 20)).toBeLessThan(1.5)
})

test('kisi tinggi cocok dengan bidang miring dan mengabaikan dinding', () => {
  const bidang = new Mesh(new PlaneGeometry(100, 100, 20, 20).rotateX(-Math.PI / 2))
  bidang.rotation.z = 0.2
  bidang.updateMatrixWorld()
  const k = new KisiTinggi(bidang, worldPosition(1000, 5, -2000))
  for (const [x, z] of [[0, 0], [20, -31], [-33.3, 12.5]] as const) {
    expect(k.tinggi(1000 + x, -2000 + z, Infinity)).toBeCloseTo(5 + x * Math.tan(0.2), 4)
  }
  expect(k.tinggi(1200, -2000, Infinity)).toBeUndefined()
  const kotak = new Mesh(new BoxGeometry(2, 4, 2))
  kotak.updateMatrixWorld()
  const t = new KisiTinggi(kotak, worldPosition(0, 0, 0))
  expect(t.tinggi(0, 0, Infinity)).toBeCloseTo(2)
  // Batas di bawah atap: tidak ada lantai lain, karena alasnya menghadap ke bawah.
  expect(t.tinggi(0, 0, 1)).toBeUndefined()
})
