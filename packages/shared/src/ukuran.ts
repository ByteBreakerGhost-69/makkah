import berkas from '../../../data/ukuran.json' with { type: 'json' }
import type { Ukuran } from './schema/ukuran.ts'

/** Tingkat akurasi menurut docs/keputusan/0001-arti-satu-banding-satu.md. */
export const TINGKAT = { bersumber: 'A', konflik: 'A', data_terbuka: 'B', perlu_verifikasi: 'C' } as const

export function buatPembaca(daftar: Ukuran[]) {
  const peta = new Map(daftar.map((u) => [u.id, u]))

  /** Entri lengkap untuk panel info: nilai, sumber, dan nilai lain yang beredar. */
  function infoUkuran(id: string): Ukuran {
    const u = peta.get(id)
    if (!u) throw new Error(`Ukuran "${id}" tidak ada di data/ukuran.json`)
    return u
  }

  /** Satu angka dalam satuan yang tertulis di registri. */
  function ukuran(id: string): number {
    const { nilai } = infoUkuran(id)
    if (nilai === null) throw new Error(`Ukuran "${id}" belum punya nilai`)
    if (typeof nilai !== 'number') throw new Error(`Ukuran "${id}" berupa daftar, pakai daftarUkuran`)
    return nilai
  }

  function daftarUkuran(id: string): number[] {
    const { nilai } = infoUkuran(id)
    if (!Array.isArray(nilai)) throw new Error(`Ukuran "${id}" bukan daftar`)
    return nilai
  }

  return { infoUkuran, ukuran, daftarUkuran }
}

/** Isinya divalidasi `pnpm check:ukuran`, jadi Zod tidak ikut ke bundle web. */
export const { infoUkuran, ukuran, daftarUkuran } = buatPembaca(berkas.ukuran as Ukuran[])
