import { expect, test } from 'vitest'
import { SUDUT, terhalangKaabah } from './kaabah.ts'

test('sudut Hajar Aswad di timur, Iraqi di utara', () => {
  const [hajar, iraqi, syami, yamani] = SUDUT
  expect(hajar!.x).toBeGreaterThan(7)
  expect(iraqi!.z).toBeLessThan(-7)
  expect(syami!.x).toBeLessThan(-7)
  expect(yamani!.z).toBeGreaterThan(7)
})

test('titik di balik Ka\'bah terhalang, yang di depannya tidak', () => {
  const mata = { x: 24, y: 1.6, z: -30 }
  expect(terhalangKaabah(mata, { x: -12, y: 2, z: 18 })).toBe(true)
  expect(terhalangKaabah(mata, { x: 12.8, y: 2.5, z: -6.8 })).toBe(false)
  // Pintu menempel di dinding yang menghadap kamera.
  expect(terhalangKaabah(mata, { x: 6.35, y: 5.7, z: -0.25 })).toBe(false)
  // Rukun Yamani berada di sudut seberang.
  expect(terhalangKaabah(mata, { x: -1.1, y: 2.6, z: 8.5 })).toBe(true)
  // Menara jam lebih tinggi dari Ka'bah.
  expect(terhalangKaabah(mata, { x: -66.5, y: 610, z: 486 })).toBe(false)
})
