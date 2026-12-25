import { expect, test } from 'vitest'
import tapak from '../../data/kaaba-tapak.json' with { type: 'json' }
import berkasUkuran from '../../data/ukuran.json' with { type: 'json' }
import berkas from '../../data/zona-terlarang.json' with { type: 'json' }
import { skemaBerkasZona } from '../../packages/content/src/schema.ts'

const { zona } = skemaBerkasZona.parse(berkas)
function ambil(id: string) {
  const hasil = zona.find((z) => z.id === id)
  if (!hasil) throw new Error(`zona ${id} tidak ada`)
  return hasil
}
const { hajar_aswad, iraqi, syami, yamani } = tapak.sudut
const SUDUT = [hajar_aswad, iraqi, syami, yamani]

/** Tertinggi di antara sumber yang bertentangan (IIS dan Smarthistory), lihat kaaba.tinggi di ukuran.json. */
const TINGGI_KAABA_TERBESAR = 15

test('AC-06.3: zona sah dan memakai titik asal dunia sebagai pusat', () => {
  for (const z of zona) expect([z.x, z.z]).toEqual([0, 0])
})

test('AC-06.3: zona atas menutup seluruh Ka\'bah untuk semua arah putar', () => {
  const tonjolan = berkasUkuran.ukuran.find((u) => u.id === 'kaaba.syadzarwan_tonjolan')?.nilai
  if (typeof tonjolan !== 'number') throw new Error('kaaba.syadzarwan_tonjolan tidak ada')
  const terjauh = Math.max(...SUDUT.map(({ u, v }) => Math.hypot(u, v))) + tonjolan * Math.SQRT2
  const atas = ambil('kaaba-atas')
  expect(atas.jari_jari_m).toBeGreaterThan(terjauh)
  expect(atas.y_maks_m).toBeGreaterThan(TINGGI_KAABA_TERBESAR)
  expect(atas.berlaku).toEqual(['jalan', 'terbang'])
})

test('zona dalam muat di dalam tapak, jadi dinding tetap bisa didekati', () => {
  const ke_dinding = SUDUT.map((a, i) => {
    const b = SUDUT[(i + 1) % SUDUT.length]!
    return Math.abs(a.u * b.v - b.u * a.v) / Math.hypot(b.u - a.u, b.v - a.v)
  })
  const dalam = ambil('kaaba-dalam')
  expect(dalam.jari_jari_m).toBeLessThan(Math.min(...ke_dinding))
  expect(dalam.y_maks_m).toBe(ambil('kaaba-atas').y_min_m)
})

test('AC-06.3: mode terbang dijaga 30 m di atas Mataf', () => {
  const udara = ambil('mataf-udara')
  expect([udara.y_min_m, udara.y_maks_m, udara.berlaku]).toEqual([0, 30, ['terbang']])
  expect(udara.jari_jari_m).toBeGreaterThan(ambil('kaaba-atas').jari_jari_m)
})
