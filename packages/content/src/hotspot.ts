import type { Hotspot } from './schema.ts'

const berkas = import.meta.glob<Hotspot>('../hotspot/*.json', { eager: true, import: 'default' })

/** Draf hanya tampil di pratinjau. Situs publik memuat yang sudah terbit (PRD-06). */
export const HOTSPOT: readonly Hotspot[] = Object.values(berkas)
  .filter((h) => h.status === 'terbit' || import.meta.env.VITE_PRODUKSI !== '1')
  .toSorted((a, b) => a.id.localeCompare(b.id))
