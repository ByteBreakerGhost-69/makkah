// Gagal bila bundle engine melewati anggaran. Jalankan setelah `pnpm build`.
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

type Manifest = Record<string, { file: string; name?: string; isEntry?: boolean; imports?: string[] }>

const akar = resolve(import.meta.dirname, '..')
const dist = join(akar, 'apps/web/dist')
const bacaJson = (jalur: string): unknown => JSON.parse(readFileSync(jalur, 'utf8'))

const manifest = bacaJson(join(dist, '.vite/manifest.json')) as Manifest
const anggaran = bacaJson(join(akar, 'data/anggaran-performa.json')) as {
  muat: { bundle_engine_gzip_kb: number }
}

/** Berkas sebuah chunk beserta semua impor statisnya. */
function berkas(kunci: string, terkumpul = new Set<string>()): Set<string> {
  const chunk = manifest[kunci]
  if (!chunk || terkumpul.has(chunk.file)) return terkumpul
  terkumpul.add(chunk.file)
  for (const impor of chunk.imports ?? []) berkas(impor, terkumpul)
  return terkumpul
}

const kb = (daftar: Iterable<string>) =>
  [...daftar].reduce((n, f) => n + gzipSync(readFileSync(join(dist, f))).length, 0) / 1024

const masuk = Object.keys(manifest).find((k) => manifest[k]?.isEntry)
const engine = Object.keys(manifest).find((k) => k.endsWith('packages/engine/src/index.ts'))
if (!masuk || !engine) throw new Error('Chunk halaman atau engine tidak ada di manifest')

const halaman = berkas(masuk)
const ukuranEngine = kb(berkas(engine).difference(halaman))
const batas = anggaran.muat.bundle_engine_gzip_kb

console.log(`halaman ${kb(halaman).toFixed(1)} KB gzip`)
console.log(`engine  ${ukuranEngine.toFixed(1)} KB gzip, batas ${batas} KB`)
if (ukuranEngine > batas) {
  console.error('Bundle engine melewati anggaran di data/anggaran-performa.json')
  process.exit(1)
}
