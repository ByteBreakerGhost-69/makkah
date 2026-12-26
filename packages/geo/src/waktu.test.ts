import { expect, test } from 'vitest'
import acuan from '../../../data/uji-matahari.json' with { type: 'json' }
import { awalHari, jamMakkah, posisiMatahari, tanggalHijriah, terangBulan, waktuSalat } from './waktu.ts'

test.each(acuan.uji)('AC-17.2: posisi matahari $id', ({ waktu_makkah, tinggi_derajat, azimut_derajat }) => {
  const p = posisiMatahari(new Date(waktu_makkah))
  expect(Math.abs(p.tinggi - tinggi_derajat)).toBeLessThan(acuan.toleransi_derajat)
  // Di dekat zenit azimut tidak berarti, sesuai keterangan berkas acuan.
  if (tinggi_derajat < 89) expect(Math.abs(p.azimut - azimut_derajat)).toBeLessThan(acuan.toleransi_derajat)
})

test('AC-17.1: matahari tepat di atas Ka\'bah pada kedua rashdul qiblah', () => {
  for (const u of acuan.uji.filter(({ id }) => id.startsWith('rashdul'))) {
    const { tinggi } = posisiMatahari(new Date(u.waktu_makkah))
    expect(tinggi).toBeGreaterThan(89.5)
    // Bayangan tiang 1 m di bawah 1 cm.
    expect(1 / Math.tan((tinggi * Math.PI) / 180)).toBeLessThan(0.01)
  }
})

test('waktu salat berurutan sepanjang tahun dan masuk akal untuk Makkah', () => {
  for (let i = 0; i < 365; i += 13) {
    const s = waktuSalat(new Date(Date.UTC(2027, 0, 1 + i, 9)))
    const jam = Object.values(s).map(jamMakkah)
    expect(jam).toEqual(jam.toSorted((a, b) => a - b))
    expect(jam[0]).toBeGreaterThan(4)
    expect(jam[0]).toBeLessThan(6)
    expect(jam[2]).toBeGreaterThan(12)
    expect(jam[2]).toBeLessThan(12.7)
    expect(jam[4]).toBeGreaterThan(17.5)
    expect(jam[4]).toBeLessThan(19.2)
  }
})

test('hari Makkah dimulai pukul 00.00 UTC+3', () => {
  expect(awalHari(new Date('2027-03-01T22:30:00Z')).toISOString()).toBe('2027-03-01T21:00:00.000Z')
  expect(jamMakkah(new Date('2027-03-01T22:30:00Z'))).toBe(1.5)
})

test('kalender Hijriah dan fase bulan', () => {
  // 1 Muharam 1448 H jatuh pada 16 Juni 2026 menurut kalender Umm al-Qura.
  expect(tanggalHijriah(new Date('2026-06-16T12:00:00+03:00'))).toMatch(/^1 Muhar+am 1448/)
  // Pertengahan bulan Hijriah selalu dekat purnama.
  expect(terangBulan(new Date('2026-06-30T00:00:00Z'))).toBeGreaterThan(0.97)
})
