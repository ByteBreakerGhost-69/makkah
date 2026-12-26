// Setiap aset harus merujuk sumber berlisensi (PRD-04).
//   node scripts/cek-sumber.ts             pemeriksaan harian
//   node scripts/cek-sumber.ts --produksi  dijalankan `pnpm build`, juga menolak sumber nonkomersial
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import { skemaBerkasAset, skemaBerkasSumber } from '../packages/shared/src/schema/sumber.ts'
import { buatLisensi } from './lisensi-data.ts'

const MEDIA = 'glb,gltf,b3dm,ktx2,tif,hdr,exr,png,jpg,jpeg,webp,avif,svg,gif,woff,woff2,ttf,otf,mp3,ogg,m4a,wav,mp4,webm,pmtiles'

export function periksa(akar: string, { produksi = false } = {}): string[] {
  const galat: string[] = []
  const baca = (berkas: string): unknown => JSON.parse(readFileSync(join(akar, berkas), 'utf8'))

  const hasilSumber = skemaBerkasSumber.safeParse(baca('data/sumber.json'))
  const hasilAset = skemaBerkasAset.safeParse(baca('data/aset.json'))
  for (const [nama, hasil] of [['sumber', hasilSumber], ['aset', hasilAset]] as const) {
    for (const isu of hasil.error?.issues ?? []) galat.push(`data/${nama}.json ${isu.path.join('.')}: ${isu.message}`)
  }
  if (!hasilSumber.success || !hasilAset.success) return galat
  const sumber = new Map(hasilSumber.data.sumber.map((s) => [s.id, s]))
  const aset = hasilAset.data

  function periksaId(berkas: string, daftar: string[]) {
    for (const id of daftar) {
      // Dibuat di proyek ini, tanpa bahan pihak ketiga.
      if (id === 'proyek') continue
      const s = sumber.get(id)
      if (!s) galat.push(`${berkas}: sumber "${id}" tidak ada di data/sumber.json`)
      else if (!s.dipakai) galat.push(`${berkas}: sumber "${id}" dilarang`)
      else if (produksi && !s.boleh_komersial) galat.push(`${berkas}: sumber "${id}" tidak boleh komersial`)
    }
  }

  const cari = (pola: string) =>
    globSync(pola, { cwd: akar, exclude: ['**/node_modules/**', '**/dist/**'], withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => posix.relative(akar.replaceAll('\\', '/'), join(f.parentPath, f.name).replaceAll('\\', '/')))

  // Sebuah tileset menyebut sumbernya sendiri, dan itu berlaku untuk semua berkas di foldernya.
  const folderTile: string[] = []
  for (const berkas of cari('{apps/web/public,pipeline/out}/**/tileset.json')) {
    folderTile.push(`${posix.dirname(berkas)}/`)
    const { asset } = baca(berkas) as { asset?: { extras?: { sumber?: unknown; lisensi?: unknown } } }
    const hasil = skemaBerkasAset.valueType.safeParse(asset?.extras?.sumber)
    if (!hasil.success) {
      galat.push(`${berkas}: asset.extras.sumber harus berisi id sumber`)
      continue
    }
    periksaId(berkas, hasil.data)
    if (hasil.data.some((id) => sumber.get(id)?.share_alike) && asset?.extras?.lisensi !== 'ODbL-1.0') {
      galat.push(`${berkas}: memakai data ODbL, jadi asset.extras.lisensi harus "ODbL-1.0"`)
    }
  }

  const berkasAset = new Set([
    ...cari('apps/web/public/**/*'),
    ...cari(`{apps,packages}/*/src/**/*.{${MEDIA}}`),
  ])
  // Nama berkas dunia memuat hash isinya, jadi di aset.json bagian itu ditulis `*`.
  const pola = Object.entries(aset)
    .filter(([k]) => k.includes('*'))
    .map(([k, s]) => ({ nama: k, sumber: s, cocok: new RegExp(`^${k.replaceAll(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[^/]*')}$`) }))
  for (const berkas of berkasAset) {
    if (folderTile.some((f) => berkas.startsWith(f))) continue
    const daftar = aset[berkas] ?? pola.find((p) => p.cocok.test(berkas))?.sumber
    if (daftar) periksaId(berkas, daftar)
    else galat.push(`${berkas}: belum terdaftar di data/aset.json`)
  }
  for (const berkas of Object.keys(aset)) {
    const ada = berkas.includes('*') ? [...berkasAset].some((b) => pola.find((p) => p.nama === berkas)!.cocok.test(b)) : berkasAset.has(berkas)
    // Dunia tidak selalu ada di mesin yang memeriksa, karena dibuat oleh pipeline.
    if (!ada && !berkas.includes('/dunia/')) galat.push(`data/aset.json: ${berkas} tidak ada`)
  }

  const lisensi = join(akar, 'LISENSI-DATA.md')
  if (!existsSync(lisensi) || readFileSync(lisensi, 'utf8').replaceAll('\r\n', '\n') !== buatLisensi(hasilSumber.data.sumber)) {
    galat.push('LISENSI-DATA.md tidak sesuai data/sumber.json. Jalankan: pnpm lisensi')
  }
  return galat
}

if (import.meta.main) {
  const galat = periksa(resolve(import.meta.dirname, '..'), { produksi: process.argv.includes('--produksi') })
  for (const g of galat) console.error(g)
  console.log(galat.length === 0 ? 'Semua aset punya sumber dan lisensi.' : `${galat.length} masalah sumber data.`)
  process.exitCode = galat.length === 0 ? 0 : 1
}
