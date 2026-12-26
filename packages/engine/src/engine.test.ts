import { expect, test, vi } from 'vitest'
import { Bus } from './bus.ts'
import { PenjagaFrame } from './kualitas.ts'

test('bus berhenti mengirim setelah pendengar dilepas', () => {
  const bus = new Bus<number>()
  const pendengar = vi.fn<(nilai: number) => void>()
  const lepas = bus.pada(pendengar)
  bus.kirim(1)
  lepas()
  bus.kirim(2)
  expect(pendengar.mock.calls).toEqual([[1]])
})

/** Waktu saat penjaga meminta kualitas diturunkan. */
function jalankan(selang: (i: number) => number) {
  const p = new PenjagaFrame(38)
  let t = 0
  for (let i = 0; i < 400; i++) {
    t += selang(i)
    if (p.catat(selang(i), t)) return t
  }
  return undefined
}

test('kualitas turun hanya bila p95 melewati anggaran selama tiga detik', () => {
  expect(jalankan(() => 16)).toBeUndefined()
  // Satu frame berat per detik bukan alasan menurunkan kualitas.
  expect(jalankan((i) => (i % 60 === 0 ? 120 : 16))).toBeUndefined()
  expect(jalankan(() => 50)).toBeGreaterThanOrEqual(3000)
  // Tab yang disembunyikan membuat jeda panjang, bukan perangkat lambat.
  expect(jalankan(() => 1000)).toBeUndefined()
})
