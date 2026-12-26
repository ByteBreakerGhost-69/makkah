export type TingkatKualitas = 'rendah' | 'sedang' | 'tinggi' | 'ultra'

export interface Kualitas {
  /** Batas atas rasio piksel layar. */
  readonly piksel: number
  readonly msaa: boolean
  /** Setengah lebar tiap kaskade bayangan di ketinggian mata, dari yang terdekat. Melebar saat terbang. */
  readonly kaskade: readonly number[]
  readonly petaBayangan: number
  readonly bloom: boolean
  /** Galat layar yang diterima sebelum petak lebih halus diminta, dalam piksel. */
  readonly galatPetak: number
  readonly cacheMB: number
  readonly citra: 'citra2k' | 'citra4k'
  /** Banyaknya jamaah saat lengang dan saat ramai. */
  readonly jamaah: readonly [number, number]
}

export const KUALITAS: Record<TingkatKualitas, Kualitas> = {
  rendah: { piksel: 0.8, msaa: false, kaskade: [110], petaBayangan: 1024, bloom: false, galatPetak: 24, cacheMB: 200, citra: 'citra2k', jamaah: [150, 400] },
  sedang: { piksel: 1.25, msaa: true, kaskade: [60, 420], petaBayangan: 1024, bloom: false, galatPetak: 16, cacheMB: 300, citra: 'citra2k', jamaah: [450, 900] },
  tinggi: { piksel: 1.5, msaa: true, kaskade: [55, 420], petaBayangan: 2048, bloom: false, galatPetak: 12, cacheMB: 700, citra: 'citra4k', jamaah: [1100, 4000] },
  ultra: { piksel: 2, msaa: true, kaskade: [40, 190, 1100], petaBayangan: 2048, bloom: true, galatPetak: 8, cacheMB: 1024, citra: 'citra4k', jamaah: [2600, 9000] },
}

const URUTAN: TingkatKualitas[] = ['rendah', 'sedang', 'tinggi', 'ultra']
export const lebihRendah = (t: TingkatKualitas): TingkatKualitas | undefined => URUTAN[URUTAN.indexOf(t) - 1]

/**
 * Menurunkan kualitas bila p95 waktu frame melewati anggaran selama tiga detik penuh.
 * Tidak pernah menaikkan sendiri, supaya gambar tidak bolak-balik berubah.
 */
export class PenjagaFrame {
  #jendela: number[] = []
  #mulai = 0
  readonly #anggaran: number

  constructor(anggaranMs: number) {
    this.#anggaran = anggaranMs
  }

  /** Mengembalikan true sekali bila kualitas perlu turun. */
  catat(selangMs: number, sekarang: number): boolean {
    // Jeda panjang berarti tab disembunyikan atau render memang berhenti, bukan perangkat lambat.
    if (selangMs > 400) {
      this.#jendela = []
      return false
    }
    if (this.#jendela.length === 0) this.#mulai = sekarang
    this.#jendela.push(selangMs)
    if (sekarang - this.#mulai < 3000) return false
    const urut = this.#jendela.toSorted((a, b) => a - b)
    this.#jendela = []
    return urut.length >= 20 && urut[Math.floor(urut.length * 0.95)]! > this.#anggaran
  }
}
