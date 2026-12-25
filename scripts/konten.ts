import { createHash } from 'node:crypto'

export const hash = (isi: string | Buffer) => createHash('sha256').update(isi).digest('hex')

function urutkan(nilai: unknown): unknown {
  if (Array.isArray(nilai)) return nilai.map(urutkan)
  if (nilai === null || typeof nilai !== 'object') return nilai
  return Object.fromEntries(
    Object.entries(nilai)
      .toSorted(([a], [b]) => (a < b ? -1 : 1))
      .map(([kunci, isi]) => [kunci, urutkan(isi)]),
  )
}

/** Hash isi konten tanpa status dan tinjauan. Urutan kunci dan spasi berkas tidak berpengaruh. */
export function hashKonten(konten: Record<string, unknown>): string {
  const { status: _status, tinjauan: _tinjauan, ...isi } = konten
  return hash(JSON.stringify(urutkan(isi)))
}
