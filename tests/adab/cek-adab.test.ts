import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { periksaAdab, periksaKata } from '../../scripts/cek-adab.ts'
import { hash, hashKonten } from '../../scripts/konten.ts'

const repo = resolve(import.meta.dirname, '../..')
const HOTSPOT = 'packages/content/hotspot/mataf.json'
let akar: string

beforeEach(() => {
  akar = mkdtempSync(join(tmpdir(), 'makkah-adab-'))
  for (const nama of ['peninjau', 'sumber', 'teks-suci', 'zona-terlarang']) {
    mkdirSync(join(akar, 'data'), { recursive: true })
    cpSync(join(repo, `data/${nama}.json`), join(akar, `data/${nama}.json`))
  }
  tulis('data/peninjau.json', {
    peninjau: [{ id: 'contoh', nama: 'Peninjau Contoh', peran: 'data uji', bersedia_dicantumkan: true }],
  })
  tulis('data/teks-suci.json', { teks: [] })
})
afterEach(() => rmSync(akar, { recursive: true, force: true }))

function tulis(berkas: string, isi: unknown) {
  mkdirSync(dirname(join(akar, berkas)), { recursive: true })
  writeFileSync(join(akar, berkas), typeof isi === 'string' ? isi : JSON.stringify(isi))
}

const draf = (tambahan: object = {}) => ({
  id: 'mataf',
  status: 'draf',
  tinjauan: null,
  isi: 'Pelataran di sekeliling Ka\'bah.',
  ...tambahan,
})
const disetujui = (konten: ReturnType<typeof draf>, status = 'terbit') => ({
  ...konten,
  status,
  tinjauan: { peninjau: 'contoh', tanggal: '2026-12-25', sha256: hashKonten(konten) },
})

test('AC-06.1: draf boleh ada saat bekerja, tetapi ditolak build produksi', () => {
  tulis(HOTSPOT, draf())
  expect(periksaAdab(akar)).toEqual([])
  expect(periksaAdab(akar, { produksi: true })).toEqual([`${HOTSPOT}: masih draf`])
  tulis(HOTSPOT, disetujui(draf()))
  expect(periksaAdab(akar, { produksi: true })).toEqual([])
})

test('status tidak bisa naik tanpa tinjauan dari peninjau terdaftar', () => {
  tulis(HOTSPOT, { ...draf(), status: 'ditinjau' })
  expect(periksaAdab(akar)[0]).toContain('wajib punya')
  tulis('data/peninjau.json', { peninjau: [] })
  tulis(HOTSPOT, disetujui(draf()))
  expect(periksaAdab(akar)).toEqual([`${HOTSPOT}: peninjau "contoh" tidak ada di data/peninjau.json`])
})

test('isi yang berubah setelah ditinjau membatalkan persetujuan', () => {
  const konten = disetujui(draf())
  tulis(HOTSPOT, JSON.stringify(Object.fromEntries(Object.entries(konten).toReversed()), null, 4))
  expect(periksaAdab(akar)).toEqual([])
  tulis(HOTSPOT, { ...konten, isi: 'Kalimat baru.' })
  expect(periksaAdab(akar)).toEqual([expect.stringContaining('isi berubah setelah ditinjau')])
})

test('AC-06.4: rilis produksi ditolak bila belum ada peninjau', () => {
  tulis('data/peninjau.json', { peninjau: [] })
  expect(periksaAdab(akar)).toEqual([])
  expect(periksaAdab(akar, { produksi: true })).toEqual([expect.stringContaining('AC-06.4')])
})

/** Kalimat contoh biasa. Teks suci tidak ditulis di tes. */
const ACUAN = '1|1|kalimat contoh pertama\n1|2|kalimat contoh kedua\n'
function pasangAcuan(isi = ACUAN) {
  const { sumber } = JSON.parse(readFileSync(join(repo, 'data/sumber.json'), 'utf8')) as { sumber: object[] }
  const uji = { ...sumber[0], id: 'acuan-uji', tanggal_ambil: '2026-12-25', sha256: hash(ACUAN) }
  tulis('data/sumber.json', { sumber: [uji] })
  tulis('data/acuan/acuan-uji.txt', isi)
}
const kutipan = (teks: string, sha256 = hash(teks)) => ({
  teks: [{ id: 'uji-1-2', jenis: 'quran', surah: 1, ayat: 2, teks, sumber: 'acuan-uji', sha256 }],
})

test('AC-06.2: teks yang berbeda dari sumber ditolak, walau hash-nya ikut diubah', () => {
  pasangAcuan()
  tulis('data/teks-suci.json', kutipan('kalimat contoh kedua'))
  expect(periksaAdab(akar)).toEqual([])
  const beda = ['data/teks-suci.json uji-1-2: hash teks berbeda dari sumber']
  tulis('data/teks-suci.json', kutipan('kalimat contoh  kedua'))
  expect(periksaAdab(akar)).toEqual(beda)
  tulis('data/teks-suci.json', kutipan('kalimat contoh kedua', hash('lain')))
  expect(periksaAdab(akar)).toEqual(beda)
})

test('AC-06.2: berkas acuan yang diubah ditolak', () => {
  pasangAcuan(ACUAN.replace('kedua', 'ketiga'))
  tulis('data/teks-suci.json', kutipan('kalimat contoh ketiga'))
  expect(periksaAdab(akar)).toEqual([
    'data/acuan/acuan-uji.txt: isinya berbeda dari sha256 di data/sumber.json',
  ])
})

test('teks Arab panjang tidak boleh ditulis langsung di konten', () => {
  tulis(HOTSPOT, draf({ istilah_arab: 'المطاف' }))
  expect(periksaAdab(akar)).toEqual([])
  tulis(HOTSPOT, draf({ isi: 'كلمة '.repeat(6) }))
  expect(periksaAdab(akar)).toEqual([expect.stringContaining('harus lewat kutipan')])
  tulis(HOTSPOT, draf({ kutipan: ['tidak-ada'] }))
  expect(periksaAdab(akar)).toEqual([expect.stringContaining('kutipan "tidak-ada"')])
})

test.each([
  'Kumpulkan poin di setiap putaran',
  'Tur ini pengganti umrah',
  'Rasakan umrah virtual dari rumah',
  'This tour replaces the Hajj',
  'Lihat posisi CCTV di gerbang',
])('ditolak: %s', (kalimat) => {
  expect(periksaKata(kalimat)).toHaveLength(1)
})

test.each([
  'Tur ini tidak menggantikan umrah atau haji',
  'Tur ini bukan pengganti ibadah haji',
  'This tour does not replace Umrah',
  'Titik ini berada di tepi Mataf',
])('diterima: %s', (kalimat) => {
  expect(periksaKata(kalimat)).toEqual([])
})

test('kata terlarang dicari di konten dan di UI', () => {
  tulis(HOTSPOT, draf({ isi: 'Dapatkan lencana' }))
  tulis('apps/web/src/a.tsx', 'export const teks = "Skor Anda"')
  expect(periksaAdab(akar)).toEqual([
    expect.stringContaining(`${HOTSPOT}: "lencana"`),
    expect.stringContaining('apps/web/src/a.tsx: "Skor"'),
  ])
})

test('alat tinjau menolak dijalankan tanpa terminal', () => {
  const hasil = spawnSync(process.execPath, [join(repo, 'scripts/tinjau.ts'), HOTSPOT, 'contoh'], { encoding: 'utf8' })
  expect(hasil.status).toBe(1)
  expect(hasil.stderr).toContain('hanya bisa dilakukan manusia')
})
