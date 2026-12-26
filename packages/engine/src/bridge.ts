import type { Kerumunan } from './jamaah/jamaah.ts'
import type { Mode, Pose } from './kamera/pose.ts'
import type { TingkatKualitas } from './kualitas.ts'

export type { Mode, Pose } from './kamera/pose.ts'
export type { TingkatKualitas } from './kualitas.ts'
export type { Kerumunan } from './jamaah/jamaah.ts'

/** Perintah dari UI ke engine. */
export type PerintahEngine =
  | { jenis: 'jeda' }
  | { jenis: 'lanjut' }
  | { jenis: 'pindah'; pose: Pose; seketika?: boolean }
  | { jenis: 'mode'; mode: Mode }
  | { jenis: 'orbit'; x: number; y: number; z: number; jarak: number; min?: number; maks?: number }
  /** `hidup` membuat jam dunia berjalan seperti jam sebenarnya. */
  | { jenis: 'waktu'; waktu: number; hidup: boolean }
  | { jenis: 'debu'; nilai: number }
  | { jenis: 'kualitas'; tingkat: TingkatKualitas | 'otomatis' }
  | { jenis: 'kurangiGerak'; nilai: boolean }
  /** Joystick atau tombol layar. -1 sampai 1. */
  | { jenis: 'gerak'; maju: number; samping: number }
  | { jenis: 'jalanKe'; x: number; z: number }
  | { jenis: 'jamaah'; ramai: Kerumunan }
  /** Hanya berlaku di harness: melepas perangkat GPU untuk menguji pemulihan. */
  | { jenis: 'ujiHilang' }

export interface KeadaanKamera {
  readonly pose: Pose
  /** Jarak mendatar ke pusat Ka'bah dalam meter. */
  readonly jarakKaabah: number
  /** Arah ke Ka'bah relatif terhadap arah pandang, -180 sampai 180. */
  readonly arahKaabah: number
  readonly url: string
}

/** Event dari engine ke UI. */
export type EventEngine =
  | { jenis: 'kemajuan'; byte: number; petakTertunda: number }
  | { jenis: 'siap'; drawCall: number; segitiga: number }
  | { jenis: 'kamera'; keadaan: KeadaanKamera }
  | { jenis: 'waktu'; waktu: number }
  | { jenis: 'kualitas'; tingkat: TingkatKualitas; otomatis: boolean }
  | { jenis: 'jaringan'; putus: boolean }
  /** GPU melepas perangkatnya. Engine ini tidak bisa dipakai lagi dan harus dibuat ulang. */
  | { jenis: 'hilang' }

export interface Statistik {
  readonly frameDigambar: number
  readonly drawCall: number
  readonly segitiga: number
  readonly geometri: number
  readonly tekstur: number
  readonly petakTertunda: number
  readonly jamaah: number
  readonly cacheMB: number
  readonly tingkat: TingkatKualitas
  readonly msFrame: number
}

/** Satu-satunya jalan antara UI dan engine. Objek three tidak pernah keluar lewat sini. */
export interface EngineBridge {
  perintah(perintah: PerintahEngine): void
  /** Mengembalikan fungsi untuk berhenti mendengarkan. */
  pada(pendengar: (event: EventEngine) => void): () => void
  /** Posisi layar (piksel CSS) dari titik dunia, atau undefined bila di luar layar atau terhalang Ka'bah. */
  keLayar(x: number, y: number, z: number): { x: number; y: number; jarak: number } | undefined
  statistik(): Statistik
  dispose(): void
}
