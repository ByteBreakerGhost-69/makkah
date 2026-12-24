import berkas from '../../../data/sumber.json' with { type: 'json' }
import type { Sumber } from './schema/sumber.ts'

/** Sumber yang tampil di produk. Isinya divalidasi `pnpm check:sumber`, jadi Zod tidak ikut ke bundle web. */
export const sumberDipakai: Sumber[] = berkas.sumber.filter((s) => s.dipakai)
