import type { Kerumunan, TingkatKualitas } from '@makkah/engine'

/** Hanya tersimpan di perangkat pengguna, tidak pernah dikirim. */
interface Ingatan {
  pose?: string
  pernahDatang?: boolean
  kualitas?: TingkatKualitas | null
  kurangiGerak?: boolean
  jamaah?: Kerumunan
}

const KUNCI = 'makkah'

export function baca(): Ingatan {
  try {
    return JSON.parse(localStorage.getItem(KUNCI) ?? '{}') as Ingatan
  } catch {
    // Penyimpanan diblokir atau isinya rusak: anggap kunjungan pertama.
    return {}
  }
}

export function simpan(baru: Ingatan) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify({ ...baca(), ...baru }))
  } catch {
    // Mode privat di sebagian browser menolak menulis; dunia tetap berjalan.
  }
}
