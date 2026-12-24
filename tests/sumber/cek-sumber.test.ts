import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { skemaBerkasSumber } from '../../packages/shared/src/schema/sumber.ts'
import { periksa } from '../../scripts/cek-sumber.ts'
import { buatLisensi } from '../../scripts/lisensi-data.ts'

const repo = resolve(import.meta.dirname, '../..')
let akar: string

beforeEach(() => {
  akar = mkdtempSync(join(tmpdir(), 'makkah-sumber-'))
  for (const berkas of ['data/sumber.json', 'data/aset.json', 'LISENSI-DATA.md']) {
    mkdirSync(dirname(join(akar, berkas)), { recursive: true })
    cpSync(join(repo, berkas), join(akar, berkas))
  }
  tulis('data/aset.json', {})
})
afterEach(() => rmSync(akar, { recursive: true, force: true }))

function tulis(berkas: string, isi: unknown) {
  mkdirSync(dirname(join(akar, berkas)), { recursive: true })
  writeFileSync(join(akar, berkas), typeof isi === 'string' ? isi : JSON.stringify(isi))
}

/** Mengubah satu sumber dan menyelaraskan LISENSI-DATA.md, supaya hanya aturan yang diuji yang gagal. */
function ubahSumber(id: string, ubah: object) {
  const isi = skemaBerkasSumber.parse(JSON.parse(readFileSync(join(akar, 'data/sumber.json'), 'utf8')))
  const sumber = isi.sumber.map((s) => (s.id === id ? { ...s, ...ubah } : s))
  tulis('data/sumber.json', { sumber })
  tulis('LISENSI-DATA.md', buatLisensi(sumber))
}

const tileset = (extras?: object) => ({ asset: { version: '1.1', extras } })

test('keadaan bersih lulus', () => {
  expect(periksa(akar, { produksi: true })).toEqual([])
})

test('AC-04.1: aset tanpa sumber ditolak, di public/ maupun di src/', () => {
  tulis('apps/web/public/marmer.ktx2', 'x')
  tulis('apps/web/src/ikon.svg', '<svg/>')
  expect(periksa(akar)).toEqual([
    'apps/web/public/marmer.ktx2: belum terdaftar di data/aset.json',
    'apps/web/src/ikon.svg: belum terdaftar di data/aset.json',
  ])
  tulis('data/aset.json', { 'apps/web/public/marmer.ktx2': ['osm'], 'apps/web/src/ikon.svg': ['tidak-ada'] })
  expect(periksa(akar)).toEqual(['apps/web/src/ikon.svg: sumber "tidak-ada" tidak ada di data/sumber.json'])
})

test('AC-04.1: manifest tile wajib menyebut sumber', () => {
  tulis('apps/web/public/tiles/kota/a1/tileset.json', tileset())
  tulis('apps/web/public/tiles/kota/a1/0.glb', 'x')
  expect(periksa(akar)).toEqual([
    'apps/web/public/tiles/kota/a1/tileset.json: asset.extras.sumber harus berisi id sumber',
  ])
  tulis('apps/web/public/tiles/kota/a1/tileset.json', tileset({ sumber: ['copdem-glo30'] }))
  expect(periksa(akar)).toEqual([])
})

test('tileset berisi data ODbL wajib menyatakan lisensinya', () => {
  const berkas = 'pipeline/out/tiles/kota/a1/tileset.json'
  tulis(berkas, tileset({ sumber: ['overture-buildings'] }))
  expect(periksa(akar)).toHaveLength(1)
  tulis(berkas, tileset({ sumber: ['overture-buildings'], lisensi: 'ODbL-1.0' }))
  expect(periksa(akar)).toEqual([])
})

test('AC-04.2: sumber nonkomersial hanya ditolak di build produksi', () => {
  ubahSumber('osm', { boleh_komersial: false })
  tulis('apps/web/public/peta.png', 'x')
  tulis('data/aset.json', { 'apps/web/public/peta.png': ['osm'] })
  expect(periksa(akar)).toEqual([])
  expect(periksa(akar, { produksi: true })).toEqual([
    'apps/web/public/peta.png: sumber "osm" tidak boleh komersial',
  ])
})

test('sumber terlarang ditolak di mana pun', () => {
  tulis('apps/web/public/kota.glb', 'x')
  tulis('data/aset.json', { 'apps/web/public/kota.glb': ['google-3d-tiles'] })
  expect(periksa(akar)).toEqual(['apps/web/public/kota.glb: sumber "google-3d-tiles" dilarang'])
})

test('registri yang tidak sah ditolak', () => {
  ubahSumber('osm', { atribusi: [] })
  expect(periksa(akar)[0]).toContain('wajib punya lisensi')
  ubahSumberMentah({ sha256: 'abc' })
  expect(periksa(akar).length).toBeGreaterThan(0)
})

function ubahSumberMentah(ubah: object) {
  const { sumber } = JSON.parse(readFileSync(join(repo, 'data/sumber.json'), 'utf8')) as { sumber: object[] }
  tulis('data/sumber.json', { sumber: [{ ...sumber[0], ...ubah }] })
}

test('entri aset yang basi dan LISENSI-DATA.md yang basi ditolak', () => {
  tulis('data/aset.json', { 'apps/web/public/hilang.png': ['osm'] })
  tulis('LISENSI-DATA.md', 'lama')
  expect(periksa(akar)).toEqual([
    'data/aset.json: apps/web/public/hilang.png tidak ada',
    'LISENSI-DATA.md tidak sesuai data/sumber.json. Jalankan: pnpm lisensi',
  ])
})
