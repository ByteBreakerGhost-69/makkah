import { z } from 'zod'

const id = z.string().regex(/^[a-z0-9]+([-_][a-z0-9]+)*$/, 'id memakai huruf kecil, angka, - atau _')
const sha256 = z.string().regex(/^[0-9a-f]{64}$/, 'sha256 harus 64 digit heksadesimal')
const teks = z.string().trim().min(1)

/** Bukti tinjauan manusia. `sha256` mengikat persetujuan ke isi yang dibaca peninjau. */
export const skemaTinjauan = z.strictObject({ peninjau: id, tanggal: z.iso.date(), sha256 })

/**
 * Dasar semua konten di packages/content/<jenis>/*.json. PRD-36, 37, 41, dan 42 menambah kolomnya sendiri,
 * jadi kolom lain dibiarkan lewat.
 */
export const skemaKonten = z
  .looseObject({
    id,
    status: z.enum(['draf', 'ditinjau', 'terbit']),
    tinjauan: skemaTinjauan.nullable(),
    /** Id di data/teks-suci.json. Ayat dan doa tidak pernah ditulis langsung di konten. */
    kutipan: z.array(id).default([]),
  })
  .refine((k) => (k.status === 'draf') === (k.tinjauan === null), {
    error: 'konten draf tidak punya tinjauan, konten ditinjau atau terbit wajib punya',
  })

const kataMaks = (maks: number) =>
  teks.refine((s) => s.split(/\s+/u).length <= maks, { error: `paling banyak ${maks} kata` })

/** packages/content/hotspot/*.json (PRD-41). Angka tidak ditulis di sini, hanya id di data/ukuran.json. */
export const skemaHotspot = z.intersection(
  skemaKonten,
  z.looseObject({
    judul: teks,
    istilah_arab: teks,
    /** Meter dunia: x timur, y atas, z selatan. */
    posisi: z.tuple([z.number(), z.number(), z.number()]),
    /** Titik di dunia hanya tampil di antara kedua jarak ini. */
    tampak_dari_m: z.number().positive(),
    tampak_mulai_m: z.number().nonnegative().default(0),
    ringkas: kataMaks(40),
    isi: kataMaks(180),
    fakta: z.array(z.strictObject({ label: teks, ukuran: teks })),
    akurasi: z.strictObject({ tingkat: z.enum(['A', 'B', 'C']), catatan: teks }),
  }),
)

/** data/peninjau.json. Repo ini publik, jadi nama hanya dicatat dengan persetujuan orangnya. */
export const skemaBerkasPeninjau = z.strictObject({
  peninjau: z.array(
    z.strictObject({
      id,
      nama: teks,
      peran: teks,
      bersedia_dicantumkan: z.literal(true, { error: 'nama hanya boleh dicatat dengan persetujuan orangnya' }),
    }),
  ),
})

const dasarTeksSuci = {
  id,
  teks,
  /** Id di data/sumber.json. Berkas acuannya data/acuan/<sumber>.txt. */
  sumber: id,
  sha256,
}

/** data/teks-suci.json. Isinya disalin dari berkas acuan, tidak pernah diketik. */
export const skemaBerkasTeksSuci = z.strictObject({
  teks: z.array(
    z.discriminatedUnion('jenis', [
      z.strictObject({
        ...dasarTeksSuci,
        jenis: z.literal('quran'),
        surah: z.int().min(1).max(114),
        ayat: z.int().min(1).max(286),
      }),
      z.strictObject({ ...dasarTeksSuci, jenis: z.literal('doa'), kunci: teks }),
      z.strictObject({ ...dasarTeksSuci, jenis: z.literal('hadis'), kunci: teks, perawi: teks, derajat: teks }),
    ]),
  ),
})

/** Silinder tegak berpusat di (x, z), meter dunia. y = 0 di lantai Mataf. */
export const skemaZonaTerlarang = z
  .strictObject({
    id,
    bentuk: z.literal('silinder'),
    x: z.number(),
    z: z.number(),
    jari_jari_m: z.number().positive(),
    y_min_m: z.number(),
    y_maks_m: z.number(),
    berlaku: z.array(z.enum(['jalan', 'terbang'])).min(1),
    alasan: teks,
    /** true bila batasnya masih lingkaran pengaman, belum mengikuti bentuk nyata. */
    sementara: z.boolean(),
  })
  .refine((v) => v.y_min_m < v.y_maks_m, { error: 'y_min_m harus di bawah y_maks_m' })

export const skemaBerkasZona = z.strictObject({ keterangan: teks, zona: z.array(skemaZonaTerlarang).min(1) })

export type Konten = z.infer<typeof skemaKonten>
export type Hotspot = z.infer<typeof skemaHotspot>
export type Tinjauan = z.infer<typeof skemaTinjauan>
export type Peninjau = z.infer<typeof skemaBerkasPeninjau>['peninjau'][number]
export type TeksSuci = z.infer<typeof skemaBerkasTeksSuci>['teks'][number]
export type ZonaTerlarang = z.infer<typeof skemaZonaTerlarang>
