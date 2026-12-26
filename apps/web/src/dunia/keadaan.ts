import type { EngineBridge, KeadaanKamera, Mode, TingkatKualitas } from '@makkah/engine'
import { create } from 'zustand'

export type Panel = 'tempat' | 'waktu' | 'setelan' | { hotspot: string } | null
/** `terputus`: unduhan awal gagal. `gagal`: perangkat tidak bisa menampilkan 3D. */
export type Tahap = 'memuat' | 'siap' | 'terputus' | 'gagal'

interface Keadaan {
  tahap: Tahap
  byte: number
  /** Sepuluh detik berlalu dan dunia belum tampil. */
  lama: boolean
  kamera: KeadaanKamera | null
  waktu: number
  waktuHidup: boolean
  panel: Panel
  kualitas: TingkatKualitas
  kualitasOtomatis: boolean
  putus: boolean
  /** UI menepi setelah beberapa detik tanpa sentuhan. */
  menepi: boolean
}

export const useDunia = create<Keadaan>(() => ({
  tahap: 'memuat',
  byte: 0,
  lama: false,
  kamera: null,
  waktu: Date.now(),
  waktuHidup: true,
  panel: null,
  kualitas: 'sedang',
  kualitasOtomatis: true,
  putus: false,
  menepi: false,
}))

let engine: EngineBridge | undefined

export const pasangEngine = (e: EngineBridge | undefined) => {
  engine = e
}
export const ambilEngine = () => engine

export const bukaPanel = (panel: Panel) => useDunia.setState({ panel, menepi: false })

export function aturWaktu(waktu: number, hidup = false) {
  engine?.perintah({ jenis: 'waktu', waktu, hidup })
  useDunia.setState({ waktu, waktuHidup: hidup })
}

export function aturMode(mode: Mode) {
  engine?.perintah({ jenis: 'mode', mode })
}

export function aturKualitas(tingkat: TingkatKualitas | 'otomatis') {
  engine?.perintah({ jenis: 'kualitas', tingkat })
  useDunia.setState(tingkat === 'otomatis' ? { kualitasOtomatis: true } : { kualitas: tingkat, kualitasOtomatis: false })
}

/** Berpindah ke pose yang memandang satu titik. */
export async function pergiKe(mata: readonly number[], pandang: readonly number[], mode: Mode, seketika = false) {
  const { memandang } = await import('@makkah/engine')
  const { worldPosition } = await import('@makkah/geo')
  const titik = ([x, y, z]: readonly number[]) => worldPosition(x!, y!, z!)
  engine?.perintah({ jenis: 'pindah', pose: memandang(titik(mata), titik(pandang), mode), seketika })
}
