// Tes PRD-00. Tanpa dependensi supaya bisa jalan sebelum PRD-01: node --test "tests/docs/*.test.mjs"
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const akar = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const baca = (jalur) => readFileSync(resolve(akar, jalur), 'utf8').replaceAll('\r\n', '\n')

const piagam = baca('docs/piagam.md')
const glosarium = baca('docs/glosarium.md')

/** Isi sebuah bagian, dari judulnya sampai judul berikutnya yang setingkat atau lebih tinggi. */
function bagian(teks, judul) {
  const baris = teks.split('\n')
  const awal = baris.findIndex((b) => /^#+ /.test(b) && b.replace(/^#+ /, '').startsWith(judul))
  assert.notEqual(awal, -1, `bagian "${judul}" tidak ditemukan`)
  const tingkat = baris[awal].match(/^#+/)[0].length
  const panjang = baris.slice(awal + 1).findIndex((b) => {
    const pagar = b.match(/^(#+) /)
    return pagar !== null && pagar[1].length <= tingkat
  })
  return baris.slice(awal + 1, panjang === -1 ? undefined : awal + 1 + panjang).join('\n').trim()
}

const istilah = glosarium
  .split('\n')
  .filter((b) => b.startsWith('| `'))
  .map((b) => b.split('|').slice(1, -1).map((sel) => sel.trim()))
const id = istilah.map(([kode]) => kode.replaceAll('`', ''))
const tigaBahasa = istilah.filter((sel) => sel.length === 6)

test('AC-00.1: tiap tingkat akurasi punya definisi, contoh, dan aturan tampilan', () => {
  for (const tingkat of ['Tingkat A', 'Tingkat B', 'Tingkat C']) {
    const isi = bagian(piagam, tingkat)
    for (const unsur of ['Definisi', 'Contoh', 'Aturan tampilan']) {
      assert.match(isi, new RegExp(`\\*\\*${unsur}:\\*\\* \\S.{10,}`), `${tingkat} tanpa ${unsur}`)
    }
  }
})

test('AC-00.2: minimal 60 istilah dalam tiga bahasa', () => {
  assert.ok(tigaBahasa.length >= 60, `baru ${tigaBahasa.length} istilah`)
  for (const [kode, indonesia, arab, inggris, , arti] of tigaBahasa) {
    assert.ok(indonesia && inggris && arti, `${kode} punya kolom kosong`)
    assert.match(arab, /^[\p{Script=Arabic}\s]+$/u, `${kode}: kolom Arab bukan aksara Arab`)
  }
})

test('AC-00.2: ID kode unik dan seragam', () => {
  const ganda = id.filter((kode, i) => id.indexOf(kode) !== i)
  assert.deepEqual(ganda, [], 'ID ganda')
  for (const kode of id) assert.match(kode, /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/)
})

test('AC-00.2: ID yang dipakai berkas data ada di glosarium', () => {
  const { ukuran } = JSON.parse(baca('data/ukuran.json'))
  const { sudut } = JSON.parse(baca('data/kaaba-tapak.json'))
  const dipakai = new Set([...ukuran.map((u) => u.id.split('.')[0]), ...Object.keys(sudut)])
  assert.deepEqual([...dipakai].filter((kode) => !id.includes(kode)), [])
})

test('AC-00.3: "Di luar lingkup" di piagam sama persis dengan PRD-00', () => {
  const asal = bagian(baca('prd/0-fondasi/PRD-00-piagam-produk.md'), 'Di luar lingkup')
  assert.ok(asal.length > 0)
  assert.equal(bagian(piagam, 'Di luar lingkup'), asal)
})

test('tautan relatif di dokumen PRD-00 menunjuk berkas yang ada', () => {
  for (const berkas of ['docs/piagam.md', 'docs/glosarium.md', 'docs/keputusan/0001-arti-satu-banding-satu.md']) {
    for (const [, tujuan] of baca(berkas).matchAll(/\]\((?!https?:|#)([^)#]+)/g)) {
      assert.ok(existsSync(resolve(akar, dirname(berkas), tujuan)), `${berkas} -> ${tujuan}`)
    }
  }
})
