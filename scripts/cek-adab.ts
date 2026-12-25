// Menegakkan docs/adab.md sejauh bisa diperiksa mesin (PRD-06).
//   node scripts/cek-adab.ts             pemeriksaan harian, konten draf boleh ada
//   node scripts/cek-adab.ts --produksi  dijalankan `pnpm build:produksi`, menolak draf dan rilis tanpa peninjau
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { z } from 'zod'
import {
  skemaBerkasPeninjau,
  skemaBerkasTeksSuci,
  skemaBerkasZona,
  skemaKonten,
  type TeksSuci,
} from '../packages/content/src/schema.ts'
import { skemaBerkasSumber } from '../packages/shared/src/schema/sumber.ts'
import { hash, hashKonten } from './konten.ts'

/** Istilah boleh ditulis Arab. Yang lebih panjang dari ini diperlakukan sebagai kutipan. */
const KATA_ARAB_MAKS = 5

const LARANGAN: { pola: RegExp; alasan: string; bolehDisangkal?: boolean }[] = [
  {
    pola: /\b(skor|lencana|leaderboard|papan peringkat|badges?|poin|scores?)\b/giu,
    alasan: 'tidak ada skor, lencana, atau peringkat untuk ibadah',
  },
  {
    pola: /\b(menggantikan|pengganti|setara( dengan)?|senilai( dengan)?|replaces?|substitutes? for|equivalent to)\s+(ibadah\s+|an?\s+|the\s+)?(umrah|haji|hajj)\b/giu,
    alasan: 'tur tidak boleh disebut pengganti umrah atau haji',
    bolehDisangkal: true,
  },
  {
    pola: /\b((umrah|haji|hajj)\s+(virtual|online|daring|digital)|virtual\s+(umrah|hajj))\b/giu,
    alasan: 'tur tidak boleh disebut pengganti umrah atau haji',
    bolehDisangkal: true,
  },
  { pola: /\b(cctv|pos keamanan|jalur vip)\b/giu, alasan: 'posisi pengamanan dan jalur VIP tidak dipetakan' },
]
const SANGKALAN = /\b(tidak|bukan|jangan|not|never|cannot)\s+(\S+\s+){0,2}$/iu

export function periksaKata(isi: string): string[] {
  return LARANGAN.flatMap(({ pola, alasan, bolehDisangkal }) =>
    [...isi.matchAll(pola)]
      .filter((m) => !(bolehDisangkal && SANGKALAN.test(isi.slice(0, m.index))))
      .map((m) => `"${m[0]}": ${alasan}`),
  )
}

function* semuaTeks(nilai: unknown): Generator<string> {
  if (typeof nilai === 'string') yield nilai
  else if (nilai !== null && typeof nilai === 'object') for (const isi of Object.values(nilai)) yield* semuaTeks(isi)
}

const kataArab = (isi: string) => isi.split(/\s+/u).filter((kata) => /\p{Script=Arabic}/u.test(kata)).length

export function periksaAdab(akar: string, { produksi = false } = {}): string[] {
  const galat: string[] = []
  const baca = (berkas: string): unknown => JSON.parse(readFileSync(join(akar, berkas), 'utf8'))
  const cari = (pola: string) =>
    globSync(pola, { cwd: akar, exclude: ['**/node_modules', '**/dist'] })
      .map((f) => f.replaceAll('\\', '/'))
      .toSorted()
  function urai<T extends z.ZodType>(berkas: string, skema: T): z.output<T> | undefined {
    const hasil = skema.safeParse(baca(berkas))
    for (const isu of hasil.error?.issues ?? []) galat.push(`${berkas} ${isu.path.join('.')}: ${isu.message}`)
    return hasil.data
  }

  const peninjau = urai('data/peninjau.json', skemaBerkasPeninjau)?.peninjau ?? []
  const teksSuci = urai('data/teks-suci.json', skemaBerkasTeksSuci)?.teks ?? []
  const sumber = urai('data/sumber.json', skemaBerkasSumber)?.sumber ?? []
  urai('data/zona-terlarang.json', skemaBerkasZona)

  function periksaTeksSuci(t: TeksSuci) {
    const nama = `data/teks-suci.json ${t.id}`
    const s = sumber.find(({ id }) => id === t.sumber)
    if (!s?.dipakai) return galat.push(`${nama}: sumber "${t.sumber}" tidak ada atau tidak dipakai`)
    const acuan = `data/acuan/${t.sumber}.txt`
    if (!existsSync(join(akar, acuan))) return galat.push(`${nama}: ${acuan} tidak ada`)
    const isi = readFileSync(join(akar, acuan))
    if (hash(isi) !== s.sha256) return galat.push(`${acuan}: isinya berbeda dari sha256 di data/sumber.json`)
    // Satu teks per baris, `kunci|teks`. Kunci ayat adalah `surah|ayat`.
    const kunci = `${t.jenis === 'quran' ? `${t.surah}|${t.ayat}` : t.kunci}|`
    const asli = isi
      .toString('utf8')
      .split(/\r?\n/)
      .find((baris) => baris.startsWith(kunci))
      ?.slice(kunci.length)
    if (asli === undefined) return galat.push(`${nama}: "${kunci}" tidak ada di ${acuan}`)
    if (hash(t.teks) !== hash(asli) || t.sha256 !== hash(asli)) {
      return galat.push(`${nama}: hash teks berbeda dari sumber`)
    }
  }
  for (const t of teksSuci) periksaTeksSuci(t)

  const idKonten = new Set<string>()
  for (const berkas of cari('packages/content/{hotspot,rute,situs,tur}/**/*.json')) {
    const konten = urai(berkas, skemaKonten)
    if (!konten) continue
    if (idKonten.has(konten.id)) galat.push(`${berkas}: id "${konten.id}" sudah dipakai`)
    idKonten.add(konten.id)
    for (const id of konten.kutipan) {
      if (!teksSuci.some((t) => t.id === id)) galat.push(`${berkas}: kutipan "${id}" tidak ada di data/teks-suci.json`)
    }
    if (konten.tinjauan) {
      const { peninjau: id, sha256 } = konten.tinjauan
      if (!peninjau.some((p) => p.id === id)) galat.push(`${berkas}: peninjau "${id}" tidak ada di data/peninjau.json`)
      if (sha256 !== hashKonten(baca(berkas) as Record<string, unknown>)) {
        galat.push(`${berkas}: isi berubah setelah ditinjau. Kembalikan ke draf dan minta tinjauan ulang`)
      }
    } else if (produksi) galat.push(`${berkas}: masih draf`)
  }

  for (const berkas of cari('packages/content/{hotspot,i18n,rute,situs,tur}/**/*.json')) {
    for (const isi of semuaTeks(baca(berkas))) {
      galat.push(...periksaKata(isi).map((g) => `${berkas}: ${g}`))
      if (!berkas.startsWith('packages/content/i18n/') && kataArab(isi) > KATA_ARAB_MAKS) {
        galat.push(`${berkas}: teks Arab panjang harus lewat kutipan di data/teks-suci.json`)
      }
    }
  }
  for (const berkas of cari('apps/web/{index.html,src/**/*.{ts,tsx}}')) {
    galat.push(...periksaKata(readFileSync(join(akar, berkas), 'utf8')).map((g) => `${berkas}: ${g}`))
  }

  if (produksi && peninjau.length === 0) {
    galat.push('data/peninjau.json: rilis publik butuh minimal satu peninjau manusia (AC-06.4)')
  }
  return galat
}

if (import.meta.main) {
  const galat = periksaAdab(resolve(import.meta.dirname, '..'), { produksi: process.argv.includes('--produksi') })
  for (const g of galat) console.error(g)
  console.log(galat.length === 0 ? 'Aturan adab yang bisa diperiksa otomatis terpenuhi.' : `${galat.length} masalah adab.`)
  process.exitCode = galat.length === 0 ? 0 : 1
}
