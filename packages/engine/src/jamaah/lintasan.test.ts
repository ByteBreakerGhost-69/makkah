import { expect, test } from 'vitest'
import { didalamLarangan, MAQAM, saf, tawaf } from './lintasan.ts'

const p = { x: 0, z: 0, arah: 0 }

test('AC-19.1: semua orang mengelilingi Ka\'bah berlawanan jarum jam, Ka\'bah di kiri', () => {
  let momentum = 0
  for (const o of tawaf(4000)) {
    o.lajur!.titik(o.s, p)
    const [maju, samping] = [Math.sin(p.arah), -Math.cos(p.arah)]
    // Dilihat dari atas dengan utara di atas, y = -z. Nilai positif berarti Ka'bah di sebelah kirinya.
    const kiri = p.z * maju - p.x * samping
    expect(kiri).toBeGreaterThan(0)
    momentum += kiri
  }
  expect(momentum).toBeGreaterThan(0)
})

test('AC-19.2: selama sepuluh menit tidak ada yang masuk ke Ka\'bah atau Hijr', () => {
  const orang = tawaf(2500)
  let terdekatMaqam = Infinity
  for (let detik = 0; detik <= 600; detik += 7.3) {
    for (const o of orang) {
      o.lajur!.titik(o.s + o.lajur!.laju * detik, p)
      if (didalamLarangan(p.x, p.z, 0.25)) throw new Error(`masuk di ${p.x}, ${p.z}`)
      terdekatMaqam = Math.min(terdekatMaqam, Math.hypot(p.x - MAQAM.x, p.z - MAQAM.z))
    }
  }
  expect(terdekatMaqam).toBeGreaterThan(1.3)
})

test('jumlahnya mengikuti permintaan, jaraknya tidak bertumpuk, dan kecepatannya wajar', () => {
  for (const n of [150, 800, 4000]) {
    const orang = tawaf(n)
    expect(orang.length).toBeLessThanOrEqual(n)
    expect(orang.length).toBeGreaterThan(n * 0.9)
  }
  const orang = tawaf(4000)
  const titik = orang.map((o) => {
    o.lajur!.titik(o.s + o.lajur!.laju * 100, p)
    return { ...p }
  })
  let rapat = 0
  for (let i = 0; i < titik.length; i++) {
    for (let k = i + 1; k < titik.length; k++) if (Math.hypot(titik[i]!.x - titik[k]!.x, titik[i]!.z - titik[k]!.z) < 0.4) rapat++
  }
  expect(rapat / orang.length).toBeLessThan(0.03)
  for (const o of orang) expect(o.lajur!.laju).toSatisfy((v: number) => v > 0.5 && v < 1.35)
})

test('saf menghadap Ka\'bah, laki-laki di depan dengan bahu tertutup', () => {
  for (const o of saf(3000)) {
    const ke = Math.hypot(o.x, o.z)
    expect((Math.sin(o.arah) * -o.x + -Math.cos(o.arah) * -o.z) / ke).toBeCloseTo(1, 5)
    if (ke < 25) expect(o.figur).toBe(1)
  }
})
