import berkas from '../../../../data/zona-terlarang.json' with { type: 'json' }

interface Zona {
  x: number
  z: number
  jari_jari_m: number
  y_min_m: number
  y_maks_m: number
  berlaku: readonly string[]
}

const ZONA = berkas.zona as readonly Zona[]
const SELA = 0.05

const di = (z: Zona, x: number, y: number, zz: number) =>
  y > z.y_min_m && y < z.y_maks_m && Math.hypot(x - z.x, zz - z.z) < z.jari_jari_m

/** `orbit` mengikuti aturan terbang: kamera berada di udara. */
const berlaku = (z: Zona, mode: string) => z.berlaku.includes(mode === 'jalan' ? 'jalan' : 'terbang')

export const terlarang = (mode: string, x: number, y: number, z: number) =>
  ZONA.some((v) => berlaku(v, mode) && di(v, x, y, z))

/**
 * Mendorong kamera ke titik terdekat di luar semua volume terlarang (PRD-06).
 * Dipasang di pengendali kamera, jadi tur dan tautan langsung pun patuh.
 */
export function patuhi(mode: string, p: { x: number; y: number; z: number }): boolean {
  let berubah = false
  // Zona bisa bertumpuk, jadi diulang sampai semuanya bersih.
  for (let i = 0; i < 8; i++) {
    const kena = ZONA.find((v) => berlaku(v, mode) && di(v, p.x, p.y, p.z))
    if (!kena) return berubah
    berubah = true
    const [dx, dz] = [p.x - kena.x, p.z - kena.z]
    const r = Math.hypot(dx, dz)
    const keSamping = kena.jari_jari_m - r
    const keAtas = kena.y_maks_m - p.y
    if (mode !== 'jalan' && keAtas <= keSamping) p.y = kena.y_maks_m + SELA
    else {
      const s = r > 1e-6 ? (kena.jari_jari_m + SELA) / r : 0
      p.x = kena.x + (s ? dx * s : kena.jari_jari_m + SELA)
      p.z = kena.z + dz * s
    }
  }
  return berubah
}
