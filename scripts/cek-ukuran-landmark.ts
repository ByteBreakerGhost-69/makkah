// Memvalidasi data/ukuran.json dan setiap id ukuran yang dipakai kode (PRD-05).
import { globSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { skemaBerkasUkuran } from '../packages/shared/src/schema/ukuran.ts'

const PANGGILAN = /\b(?:info|daftar)?_?ukuran\(\s*['"]([^'"]+)['"]\s*\)/gi

export function periksaUkuran(akar: string): string[] {
  const hasil = skemaBerkasUkuran.safeParse(JSON.parse(readFileSync(join(akar, 'data/ukuran.json'), 'utf8')))
  if (!hasil.success) return hasil.error.issues.map((i) => `data/ukuran.json ${i.path.join('.')}: ${i.message}`)

  const galat: string[] = []
  const id = new Set(hasil.data.ukuran.map((u) => u.id))
  const dokumen = readFileSync(join(akar, 'docs/ukuran-konflik.md'), 'utf8')
  for (const u of hasil.data.ukuran) {
    if (u.nilai_lain.length > 0 && !dokumen.includes(`\`${u.id}\``)) {
      galat.push(`docs/ukuran-konflik.md: alasan untuk "${u.id}" belum ditulis`)
    }
  }

  const kode = globSync(['{apps,packages}/*/src/**/*.{ts,tsx}', 'pipeline/**/*.py'], {
    cwd: akar,
    exclude: ['**/node_modules', '**/.venv', '**/*.test.ts', '**/tests'],
  })
  for (const berkas of kode) {
    for (const [, dipakai] of readFileSync(join(akar, berkas), 'utf8').matchAll(PANGGILAN)) {
      if (dipakai && !id.has(dipakai)) galat.push(`${berkas}: ukuran "${dipakai}" tidak ada di data/ukuran.json`)
    }
  }
  return galat
}

if (import.meta.main) {
  const galat = periksaUkuran(resolve(import.meta.dirname, '..'))
  for (const g of galat) console.error(g)
  console.log(galat.length === 0 ? 'Registri ukuran sah.' : `${galat.length} masalah ukuran.`)
  process.exitCode = galat.length === 0 ? 0 : 1
}
