/** Perintah dari UI ke engine. */
export type PerintahEngine = { jenis: 'jeda' } | { jenis: 'lanjut' }

/** Event dari engine ke UI. */
export type EventEngine = { jenis: 'siap'; drawCall: number; segitiga: number }

/** Satu-satunya jalan antara UI dan engine. Objek three tidak pernah keluar lewat sini. */
export interface EngineBridge {
  perintah(perintah: PerintahEngine): void
  /** Mengembalikan fungsi untuk berhenti mendengarkan. */
  pada(pendengar: (event: EventEngine) => void): () => void
  dispose(): void
}
