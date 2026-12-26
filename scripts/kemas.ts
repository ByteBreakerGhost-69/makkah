// Mengompres keluaran pipeline dan menaruhnya di apps/web/public/dunia/<tileset>/<hash>/ (PRD-11).
//   node scripts/kemas.ts            semua tileset yang ada
//   node scripts/kemas.ts kota       satu tileset
// Nama folder adalah hash isinya, jadi boleh di-cache selamanya. dunia/rilis.json menunjuk versi terkini.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'

const akar = resolve(import.meta.dirname, '..')
const SUMBER = join(akar, 'pipeline/out')
const TUJUAN = join(akar, 'apps/web/public/dunia')

/** Bit posisi per tileset. 14 bit di petak 1,1 km berarti 7 cm; landmark kecil butuh lebih teliti. */
const BIT_POSISI: Record<string, number> = { terrain: 14, kota: 14, landmark: 16, jalan: 16 }

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

export async function kompres(isi: Uint8Array, bitPosisi: number): Promise<Uint8Array> {
  const dokumen = await io.readBinary(isi)
  dokumen.setLogger({ debug() {}, info() {}, warn: (p) => p.includes('Skipping TEXCOORD') || console.warn(p), error: console.error })
  await dokumen.transform(
    meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: bitPosisi, quantizeTexcoord: 16, quantizeNormal: 8 }),
  )
  return io.writeBinary(dokumen)
}

interface Simpul {
  content?: { uri: string }
  children?: Simpul[]
}

async function kemasTileset(nama: string) {
  const asal = join(SUMBER, nama)
  const sementara = join(TUJUAN, nama, '.sementara')
  rmSync(sementara, { recursive: true, force: true })
  mkdirSync(sementara, { recursive: true })
  const hash = createHash('sha256')
  let byte = 0
  let terbesar = 0
  const berkas = readdirSync(asal).filter((f) => f.endsWith('.glb')).toSorted()
  for (const f of berkas) {
    const isi = await kompres(readFileSync(join(asal, f)), BIT_POSISI[nama] ?? 16)
    hash.update(f).update(isi)
    writeFileSync(join(sementara, f), isi)
    byte += isi.length
    terbesar = Math.max(terbesar, isi.length)
  }
  const tileset = JSON.parse(readFileSync(join(asal, 'tileset.json'), 'utf8')) as {
    asset: { extras: Record<string, unknown> }
    root: Simpul
  }
  hash.update(JSON.stringify(tileset))
  const versi = hash.digest('hex').slice(0, 12)
  tileset.asset.extras.build = versi
  writeFileSync(join(sementara, 'tileset.json'), JSON.stringify(tileset))
  for (const lama of readdirSync(join(TUJUAN, nama))) {
    if (lama !== '.sementara') rmSync(join(TUJUAN, nama, lama), { recursive: true })
  }
  renameSync(sementara, join(TUJUAN, nama, versi))
  console.log(`${nama}/${versi}: ${berkas.length} petak, ${(byte / 1e6).toFixed(1)} MB, terbesar ${Math.round(terbesar / 1e3)} KB`)
  return `${nama}/${versi}/tileset.json`
}

async function kemasBerkas(nama: string) {
  const mentah = readFileSync(join(SUMBER, 'aset', nama))
  const isi = nama.endsWith('.glb') ? await kompres(mentah, 14) : mentah
  const versi = createHash('sha256').update(isi).digest('hex').slice(0, 12)
  const [batang, akhiran] = nama.split('.') as [string, string]
  for (const lama of readdirSync(join(TUJUAN, 'aset'))) {
    if (lama.startsWith(`${batang}-`)) rmSync(join(TUJUAN, 'aset', lama))
  }
  const tujuan = `aset/${batang}-${versi}.${akhiran}`
  writeFileSync(join(TUJUAN, tujuan), isi)
  return tujuan
}

if (import.meta.main) {
  const pilihan = process.argv.slice(2)
  const berkasRilis = join(TUJUAN, 'rilis.json')
  mkdirSync(join(TUJUAN, 'aset'), { recursive: true })
  const rilis: Record<string, string> = existsSync(berkasRilis) ? JSON.parse(readFileSync(berkasRilis, 'utf8')) : {}
  for (const nama of ['terrain', 'kota', 'landmark', 'jalan']) {
    if (pilihan.length > 0 && !pilihan.includes(nama)) continue
    if (existsSync(join(SUMBER, nama, 'tileset.json'))) rilis[nama] = await kemasTileset(nama)
  }
  if (existsSync(join(SUMBER, 'aset')) && (pilihan.length === 0 || pilihan.includes('aset'))) {
    for (const nama of readdirSync(join(SUMBER, 'aset'))) rilis[nama.split('.')[0]!] = await kemasBerkas(nama)
  }
  writeFileSync(berkasRilis, `${JSON.stringify(rilis, null, 2)}\n`)
}
