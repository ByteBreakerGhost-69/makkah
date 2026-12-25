import { expect, test } from 'vitest'
import { Atmosfer, LEBAR, TINGGI, type Warna } from './atmosfer.ts'

const rad = (d: number) => (d * Math.PI) / 180
const a = new Atmosfer(0.35)
const lihat = (el: number, az: number, matahari: number) => a.langit(rad(el), rad(az), rad(matahari), [0, 0, 0]) as Warna
const terang = ([r, g, b]: Warna) => 0.2126 * r + 0.7152 * g + 0.0722 * b

test('langit siang biru di zenit dan lebih terang di cakrawala', () => {
  const zenit = lihat(65, 180, 55)
  expect(zenit[2]).toBeGreaterThan(zenit[0] * 1.6)
  expect(terang(lihat(3, 180, 55))).toBeGreaterThan(terang(zenit))
})

test('matahari terbenam memerah', () => {
  const siang = a.tembus(300, Math.sin(rad(60)), [0, 0, 0])
  const senja = a.tembus(300, Math.sin(rad(2)), [0, 0, 0])
  expect(siang[0] / siang[2]).toBeLessThan(1.9)
  expect(senja[0] / senja[2]).toBeGreaterThan(4)
})

test('makin berdebu makin sedikit cahaya langsung', () => {
  const bersih = new Atmosfer(0).tembus(300, 0.5, [0, 0, 0])
  const debu = new Atmosfer(1).tembus(300, 0.5, [0, 0, 0])
  expect(terang(debu)).toBeLessThan(terang(bersih) * 0.75)
})

test('AC-17.3: 24 jam tanpa lompatan kecerahan langit', () => {
  const peta = new Float32Array(LEBAR * TINGGI * 4)
  let lalu: number | undefined
  let terbesar = 0
  for (let el = -20; el <= 80; el += 1) {
    a.isiPeta(rad(el), peta)
    const kini = terang(Atmosfer.irradiansi(peta))
    expect(Number.isFinite(kini)).toBe(true)
    if (lalu !== undefined) terbesar = Math.max(terbesar, Math.abs(kini - lalu))
    lalu = kini
  }
  // Siang irradiansinya sekitar 0,3; satu derajat tidak boleh melompat lebih dari 5% dari itu.
  expect(terbesar).toBeLessThan(0.015)
})
