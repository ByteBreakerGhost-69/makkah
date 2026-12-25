// Dijalankan peninjau manusia: pnpm tinjau <berkas konten> <id peninjau> [terbit]
// Menampilkan isi, meminta nama lengkap, lalu mencatat tanggal dan hash isi yang disetujui.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { skemaBerkasPeninjau, skemaKonten } from '../packages/content/src/schema.ts'
import { hashKonten } from './konten.ts'

const [berkas, idPeninjau, status = 'ditinjau'] = process.argv.slice(2)

function gagal(pesan: string): never {
  console.error(pesan)
  process.exit(1)
}

if (!berkas || !idPeninjau || !['ditinjau', 'terbit'].includes(status)) {
  gagal('Pakai: pnpm tinjau <berkas konten> <id peninjau> [terbit]')
}
if (!process.stdin.isTTY) gagal('Tinjauan hanya bisa dilakukan manusia di terminal, bukan oleh skrip atau agen AI.')

const akar = resolve(import.meta.dirname, '..')
const baca = (jalur: string) => JSON.parse(readFileSync(jalur, 'utf8')) as Record<string, unknown>
const { peninjau } = skemaBerkasPeninjau.parse(baca(join(akar, 'data/peninjau.json')))
const orang = peninjau.find((p) => p.id === idPeninjau)
if (!orang) gagal(`"${idPeninjau}" tidak ada di data/peninjau.json`)

const jalur = resolve(berkas)
const konten = baca(jalur)
skemaKonten.parse(konten)
const { status: _status, tinjauan: _tinjauan, ...isi } = konten
console.log(JSON.stringify(isi, null, 2))

const tanya = createInterface({ input: process.stdin, output: process.stdout })
const jawaban = await tanya.question(
  `\nSaya sudah membaca seluruh isi di atas dan menyetujuinya sebagai "${status}".\nKetik nama lengkap Anda untuk menyetujui: `,
)
tanya.close()
if (jawaban.trim() !== orang.nama) gagal('Nama tidak cocok. Tidak ada yang diubah.')

const tanggal = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
const hasil = { ...konten, status, tinjauan: { peninjau: orang.id, tanggal, sha256: hashKonten(konten) } }
writeFileSync(jalur, `${JSON.stringify(hasil, null, 2)}\n`)
console.log(`${berkas} tercatat ${status} oleh ${orang.nama}.`)
