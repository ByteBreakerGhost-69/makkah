import { z } from 'zod'

const https = z.url({ protocol: /^https$/ })
const nilai = z.union([z.number().positive(), z.array(z.number().positive()).min(1)])

/** Sumber yang bisa diukur ulang siapa saja. Lisensinya tercatat di data/sumber.json. */
const DATA_TERBUKA = ['https://www.openstreetmap.org/', 'https://registry.opendata.aws/copernicus-dem/']

export const skemaUkuran = z
  .strictObject({
    /** `<id glosarium>.<ukuran>`, lihat docs/glosarium.md. */
    id: z.string().regex(/^[a-z0-9_]+\.[a-z0-9_]+$/, 'id berbentuk <objek>.<ukuran>'),
    nama: z.string().min(1),
    nilai: nilai.nullable(),
    satuan: z.enum(['m', 'm2', 'km2', 'lantai', 'buah']),
    status: z.enum(['bersumber', 'konflik', 'data_terbuka', 'perlu_verifikasi']),
    sumber: z.array(https),
    /** Angka lain yang beredar. Selalu ditampilkan bersama `nilai`. */
    nilai_lain: z.array(z.strictObject({ nilai: z.number().positive(), sumber: https, catatan: z.string() })),
    catatan: z.string(),
  })
  .superRefine((u, ctx) => {
    const tolak = (pesan: string) => ctx.addIssue({ code: 'custom', message: `${u.id}: ${pesan}` })
    if (u.status === 'perlu_verifikasi') return
    if (u.nilai === null) tolak(`status ${u.status} wajib punya nilai`)
    if (u.sumber.length === 0) tolak(`status ${u.status} wajib punya sumber`)
    if (u.status === 'konflik' && u.nilai_lain.length === 0) tolak('konflik wajib menyebut nilai_lain')
    if (u.status === 'konflik' && !u.catatan) tolak('konflik wajib punya alasan di catatan')
    if (u.status === 'data_terbuka' && !u.sumber.some((s) => DATA_TERBUKA.some((d) => s.startsWith(d)))) {
      tolak('data_terbuka wajib menunjuk objek OpenStreetMap atau Copernicus DEM')
    }
  })

export const skemaBerkasUkuran = z.strictObject({
  diambil: z.iso.date(),
  arti_status: z.record(z.string(), z.string()),
  ukuran: z.array(skemaUkuran).refine((daftar) => new Set(daftar.map((u) => u.id)).size === daftar.length, {
    error: 'id ukuran harus unik',
  }),
})

export type Ukuran = z.infer<typeof skemaUkuran>
