import { expect, test } from 'vitest'
import { Kendali, type Medan } from './kendali.ts'
import { dariUrl, jarakPose, keUrl, type Pose, selisihArah } from './pose.ts'
import { patuhi, terlarang } from './zona.ts'

/** Bukit landai supaya pemeriksaan "di bawah tanah" ada artinya. */
const tanah = (x: number, z: number) => 40 * Math.sin(x / 900) * Math.cos(z / 700) * Math.min(1, Math.hypot(x, z) / 600)
const medan: Medan = { lantai: (x, z) => tanah(x, z), geser: (_ax, _az, x, z) => ({ x, z }) }
const AWAL: Pose = { x: 30, y: 1.6, z: 40, arah: 320, sudut: 0, mode: 'jalan' }

function acak(benih: number) {
  let a = benih
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

test('AC-15.1: pose dari URL kembali dalam 5 cm dan 0,1 derajat', () => {
  const r = acak(1)
  for (let i = 0; i < 500; i++) {
    const p: Pose = {
      x: r() * 30_000 - 12_000,
      y: r() * 800,
      z: r() * 26_000 - 13_000,
      arah: r() * 360,
      sudut: r() * 160 - 80,
      mode: r() < 0.5 ? 'jalan' : 'terbang',
    }
    const kembali = dariUrl(`#h=mataf&${keUrl(p)}`)!
    expect(jarakPose(p, kembali)).toBeLessThan(0.05)
    expect(Math.abs(selisihArah(p.arah, kembali.arah))).toBeLessThan(0.1)
    expect(Math.abs(p.sudut - kembali.sudut)).toBeLessThan(0.1)
    expect(kembali.mode).toBe(p.mode)
  }
})

test('URL rusak atau di luar kota ditolak', () => {
  for (const h of ['', '#@1,2,3', '#@39.8,21.4,abc,0,0,jalan', '#@39.8,21.4,2,0,0,menyelam', '#@106.8,-6.2,2,0,0,jalan']) {
    expect(dariUrl(h)).toBeUndefined()
  }
})

test('AC-15.2: 1.000 perintah acak tidak pernah masuk zona terlarang atau bawah tanah', () => {
  const r = acak(2)
  const k = new Kendali(medan, AWAL)
  const periksa = () => {
    const p = k.pose
    expect(p.y).toBeGreaterThan(tanah(p.x, p.z) + 0.5)
    // Di tengah perpindahan hanya bagian dalam dan atas Ka'bah yang dijaga.
    expect(terlarang(k.sedangPindah ? 'jalan' : p.mode, p.x, p.y, p.z)).toBe(false)
  }
  for (let i = 0; i < 1000; i++) {
    const n = r()
    if (n < 0.2) {
      const dekat = r() < 0.6
      const s = dekat ? 60 : 9000
      const mode = r() < 0.5 ? 'jalan' : 'terbang'
      k.pindahKe({ x: (r() - 0.5) * s, y: r() * (dekat ? 40 : 900), z: (r() - 0.5) * s, arah: r() * 360, sudut: 0, mode }, { seketika: r() < 0.4 })
    } else if (n < 0.3) k.setMode((['jalan', 'terbang', 'orbit'] as const)[Math.floor(r() * 3)]!)
    else if (n < 0.45) k.jalanKe((r() - 0.5) * 30, (r() - 0.5) * 30)
    else if (n < 0.6) k.tolehkan(r() * 200 - 100, r() * 100 - 50)
    else if (n < 0.7) k.zum(0.5 + r())
    else Object.assign(k.masukan, { maju: r() * 2 - 1, samping: r() * 2 - 1, naik: r() * 2 - 1, cepat: r() < 0.5 })
    for (let j = 0; j < 12; j++) {
      k.langkah(1 / 30)
      periksa()
    }
  }
}, 20_000)

test('berjalan ke titik 50 m sampai tanpa kelebihan', () => {
  const k = new Kendali({ lantai: () => 0, geser: (_a, _b, x, z) => ({ x, z }) }, AWAL)
  k.jalanKe(60, 80)
  let detik = 0
  while (k.tujuanJalan && detik < 60) {
    k.langkah(1 / 60)
    detik += 1 / 60
  }
  expect(Math.hypot(k.pose.x - 60, k.pose.z - 80)).toBeLessThan(0.1)
  expect(detik).toBeLessThan(25)
})

test('mengurangi gerak membuat perpindahan seketika', () => {
  const k = new Kendali(medan, AWAL)
  k.kurangiGerak = true
  k.pindahKe({ ...AWAL, x: 500 })
  expect(k.pose.x).toBe(500)
  expect(k.sedangPindah).toBe(false)
  // Perubahannya tetap dilaporkan, supaya jarak dan alamat di layar tidak basi.
  expect(k.langkah(1 / 60)).toBe(true)
  expect(k.langkah(1 / 60)).toBe(false)
})

test('zona mendorong keluar ke sisi terdekat', () => {
  const p = { x: 3, y: 1.6, z: 0 }
  expect(patuhi('jalan', p)).toBe(true)
  expect(Math.hypot(p.x, p.z)).toBeGreaterThan(4.8)
  const q = { x: 40, y: 29, z: 0 }
  patuhi('terbang', q)
  expect(q).toEqual({ x: 40, y: 30.05, z: 0 })
})
