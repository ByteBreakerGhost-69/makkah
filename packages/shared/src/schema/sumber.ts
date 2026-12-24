import { z } from 'zod'

const https = z.url({ protocol: /^https$/ })

export const skemaSumber = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id memakai huruf kecil, angka, dan tanda hubung'),
    nama: z.string().min(1),
    url: https,
    lisensi: z.string(),
    lisensi_url: https,
    /** Kalimat wajib, disalin persis dari dokumen lisensi. Satu butir per baris. */
    atribusi: z.array(z.string().min(1)),
    /** Kredit pendek untuk sudut layar. */
    atribusi_singkat: z.string(),
    dipakai: z.boolean(),
    boleh_komersial: z.boolean(),
    share_alike: z.boolean(),
    /** Berkas yang diambil `pnpm data fetch`. Kosong bila sumber diambil dengan kueri. */
    unduhan: z.array(https),
    tanggal_ambil: z.iso.date().nullable(),
    /** Satu berkas: hash berkas itu. Beberapa berkas: hash dari gabungan hash menurut urutan `unduhan`. */
    sha256: z
      .string()
      .regex(/^[0-9a-f]{64}$/)
      .nullable(),
    catatan: z.string(),
  })
  .refine((s) => !s.dipakai || (s.lisensi && s.atribusi.length > 0 && s.atribusi_singkat), {
    error: 'sumber yang dipakai wajib punya lisensi, atribusi, dan atribusi_singkat',
  })
  .refine((s) => (s.tanggal_ambil === null) === (s.sha256 === null), {
    error: 'tanggal_ambil dan sha256 diisi bersamaan',
  })

export const skemaBerkasSumber = z.strictObject({
  sumber: z.array(skemaSumber).refine((daftar) => new Set(daftar.map((s) => s.id)).size === daftar.length, {
    error: 'id sumber harus unik',
  }),
})

/** `data/aset.json`: jalur aset dari akar repo ke id sumbernya. */
export const skemaBerkasAset = z.record(z.string(), z.array(z.string()).min(1))

export type Sumber = z.infer<typeof skemaSumber>
