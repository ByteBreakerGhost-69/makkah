import ukuran from '../../../../data/ukuran.json' with { type: 'json' }
import { SUDUT } from '../dunia/kaabah.ts'

const U = (id: string) => ukuran.ukuran.find((u) => u.id === id)!.nilai as number

/** Jarak badan orang terluar dari dinding. */
const BADAN = 0.45
const SYADZARWAN = 0.55
const LAJUR = 0.78
const RUAS = 720
const TAU = 2 * Math.PI
/** Pusat Maqam Ibrahim di dunia, sama dengan out/denah.json. */
export const MAQAM = { x: 12.783, z: -6.853 }
export const RADIUS_TERLUAR = 33

/** Pusat dan jari-jari luar dinding Hijr, dihitung dari sisi antara sudut Iraqi dan Syami. */
export const HIJR = (() => {
  const [, a, b] = SUDUT as unknown as { x: number; z: number }[]
  const [ex, ez] = [b!.x - a!.x, b!.z - a!.z]
  const l = Math.hypot(ex, ez)
  const [tx, tz] = [(a!.x + b!.x) / 2, (a!.z + b!.z) / 2]
  const tanda = (-ez / l) * tx + (ex / l) * tz > 0 ? 1 : -1
  const r = U('hijr.jari_jari_dalam')
  const jauh = U('hijr.kedalaman_dalam') - r
  return { x: tx + ((tanda * -ez) / l) * jauh, z: tz + ((tanda * ex) / l) * jauh, jari: r + U('hijr.dinding_tebal') }
})()

/** Titik itu di dalam Ka'bah, syadzarwannya, atau di dalam lingkar Hijr. Dipakai tes AC-19.2. */
export function didalamLarangan(x: number, z: number, longgar = 0): boolean {
  if (Math.hypot(x - HIJR.x, z - HIJR.z) < HIJR.jari + longgar) return true
  return SUDUT.every((p, i) => {
    const q = SUDUT[(i + 1) % 4]!
    const l = Math.hypot(q.x - p.x, q.z - p.z)
    return (-(q.z - p.z) / l) * (x - p.x) + ((q.x - p.x) / l) * (z - p.z) < longgar
  })
}

/**
 * Jari-jari terdekat yang boleh dilalui di tiap arah: tepi luar Ka'bah dan dinding Hijr ditambah jarak
 * badan. Arah 0 ke timur dan bertambah berlawanan jarum jam dilihat dari atas.
 */
const TEPI = (() => {
  const mentah = Float64Array.from({ length: RUAS }, (_, i) => {
    const a = (i / RUAS) * TAU
    const [c, s] = [Math.cos(a), -Math.sin(a)]
    let r = 22
    while (r > 3 && !didalamLarangan(c * r, s * r, SYADZARWAN + BADAN)) r -= 0.02
    return r + 0.02
  })
  // Diperlebar lalu dihaluskan, supaya orang berbelok wajar dan tetap di luar batas.
  const lebar = 14
  const penuh = mentah.map((_, i) => Math.max(...Array.from({ length: 2 * lebar + 1 }, (_v, k) => mentah[(i + k - lebar + RUAS) % RUAS]!)))
  return penuh.map((_, i) => {
    let [jumlah, bobot] = [0, 0]
    for (let k = -lebar; k <= lebar; k++) {
      const w = Math.exp((-k * k) / 60)
      jumlah += penuh[(i + k + RUAS) % RUAS]! * w
      bobot += w
    }
    return jumlah / bobot
  })
})()
const TERDEKAT = Math.min(...TEPI)
const RM = Math.hypot(MAQAM.x, MAQAM.z)
const ARAH_MAQAM = Math.atan2(-MAQAM.z, MAQAM.x)

function jariJari(rho: number, a: number): number {
  const i = ((a / TAU) * RUAS + RUAS) % RUAS
  const [i0, f] = [Math.floor(i), i % 1]
  const tepi = TEPI[i0 % RUAS]! * (1 - f) + TEPI[(i0 + 1) % RUAS]! * f
  // Meluruh pelan menjadi lingkaran: bila terlalu cepat, lajur di depan Hijr saling berhimpit.
  const e = Math.exp(-rho / 22)
  let r = tepi * e + TERDEKAT * (1 - e) + rho
  // Lajur yang menuju Maqam Ibrahim terbelah ke kiri dan ke kanannya.
  const sejajar = Math.atan2(Math.sin(a - ARAH_MAQAM), Math.cos(a - ARAH_MAQAM)) * RM
  if (Math.abs(sejajar) < 9) {
    const d = r - RM
    r += (d < 0 ? -1 : 1) * 2.1 * Math.exp(-Math.abs(d) / 9) * Math.cos((sejajar / 18) * Math.PI) ** 2
  }
  return r
}

/** Satu lajur tawaf sebagai tabel titik berjarak sama, jadi orang di satu lajur tidak pernah bertabrakan. */
export class Lajur {
  readonly rho: number
  readonly panjang: number
  readonly laju: number
  readonly #n: number
  readonly #x: Float32Array
  readonly #z: Float32Array

  constructor(rho: number, laju: number) {
    this.rho = rho
    this.laju = laju
    const padat = 1440
    const [x, z, s] = [new Float64Array(padat + 1), new Float64Array(padat + 1), new Float64Array(padat + 1)]
    for (let i = 0; i <= padat; i++) {
      const a = ((i % padat) / padat) * TAU
      const r = jariJari(rho, a)
      x[i] = r * Math.cos(a)
      z[i] = -r * Math.sin(a)
      if (i > 0) s[i] = s[i - 1]! + Math.hypot(x[i]! - x[i - 1]!, z[i]! - z[i - 1]!)
    }
    this.panjang = s[padat]!
    this.#n = Math.ceil(this.panjang / 0.4)
    this.#x = new Float32Array(this.#n)
    this.#z = new Float32Array(this.#n)
    for (let k = 0, i = 0; k < this.#n; k++) {
      const t = (k / this.#n) * this.panjang
      while (s[i + 1]! < t) i++
      const f = (t - s[i]!) / (s[i + 1]! - s[i]! || 1)
      this.#x[k] = x[i]! + (x[i + 1]! - x[i]!) * f
      this.#z[k] = z[i]! + (z[i + 1]! - z[i]!) * f
    }
  }

  /** Posisi dan arah hadap (radian, 0 ke utara, searah jarum jam) di jarak s sepanjang lajur. */
  titik(s: number, hasil: { x: number; z: number; arah: number }) {
    const u = (((s / this.panjang) % 1) + 1) % 1 * this.#n
    const i = Math.floor(u)
    const [f, j] = [u - i, (i + 1) % this.#n]
    const [xa, za, xb, zb] = [this.#x[i % this.#n]!, this.#z[i % this.#n]!, this.#x[j]!, this.#z[j]!]
    hasil.x = xa + (xb - xa) * f
    hasil.z = za + (zb - za) * f
    hasil.arah = Math.atan2(xb - xa, -(zb - za))
  }
}

export interface Orang {
  lajur: Lajur | undefined
  /** Jarak awal di lajur, atau x bila berdiri. */
  s: number
  x: number
  z: number
  arah: number
  figur: number
  tinggi: number
  kain: number
  kulit: number
  fase: number
}

/** Urutan figur di pipeline/crowd/jamaah.py. */
export const FIGUR = ['pria', 'pria-tutup', 'wanita', 'wanita-lebar', 'kursi-roda'] as const
const WANITA = 2

function acakTetap(benih: number) {
  let b = benih >>> 0
  return () => {
    b = (Math.imul(b, 1_664_525) + 1_013_904_223) >>> 0
    return b / 2 ** 32
  }
}

function rupa(acak: () => number, figur: number): Pick<Orang, 'figur' | 'tinggi' | 'kain' | 'kulit' | 'fase'> {
  const wanita = figur === WANITA || figur === WANITA + 1
  return {
    figur,
    tinggi: (wanita ? 0.93 : 0.98) + (acak() - 0.5) * 0.13,
    // 0 kain ihram putih; sisanya nomor warna abaya.
    kain: wanita ? 1 + Math.floor(acak() ** 1.7 * 7) : 0,
    kulit: acak(),
    fase: acak() * TAU,
  }
}

/** Jamaah yang bertawaf: rapat dan pelan di dekat Ka'bah, makin longgar dan cepat ke luar. */
export function tawaf(jumlah: number): Orang[] {
  const acak = acakTetap(1_447)
  const lajur: Lajur[] = []
  for (let rho = 0; TERDEKAT + rho < RADIUS_TERLUAR; rho += LAJUR) {
    lajur.push(new Lajur(rho, 0.62 + 0.62 * Math.min(1, rho / 18) + (acak() - 0.5) * 0.09))
  }
  const banyakDi = (rapat: number) => lajur.map((l) => Math.floor(l.panjang / Math.max(0.82, rapat * (1 + (l.rho / 13) ** 1.6))))
  let [a, b] = [0.4, 60]
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2
    if (banyakDi(m).reduce((x, y) => x + y, 0) > jumlah) a = m
    else b = m
  }
  const hasil: Orang[] = []
  for (const [i, n] of banyakDi(b).entries()) {
    const l = lajur[i]!
    const geser = acak()
    for (let k = 0; k < n; k++) {
      const p = acak()
      // Kursi roda hanya di lajur luar yang longgar.
      const figur = l.rho > 14 && p > 0.985 ? 4 : p < 0.4 ? 0 : p < 0.55 ? 1 : p < 0.82 ? 2 : 3
      const longgar = Math.max(0, l.panjang / n - 0.9)
      hasil.push({ lajur: l, s: ((k + geser) / n) * l.panjang + (acak() - 0.5) * longgar * 0.8, x: 0, z: 0, arah: 0, ...rupa(acak, figur) })
    }
  }
  return hasil
}

/** Saf salat: lingkaran menghadap Ka'bah, laki-laki di depan. Semua berdiri diam. */
export function saf(jumlah: number): Orang[] {
  const acak = acakTetap(1_448)
  const hasil: Orang[] = []
  for (let r = 10.54; r < 46 && hasil.length < jumlah; r += 1.24) {
    const n = Math.floor((TAU * r) / 0.64)
    for (let k = 0; k < n && hasil.length < jumlah; k++) {
      const a = (k / n) * TAU
      const [x, z] = [Math.cos(a) * r, -Math.sin(a) * r]
      if (didalamLarangan(x, z, 1.1) || Math.hypot(x - MAQAM.x, z - MAQAM.z) < 2.2 || acak() < 0.05) continue
      // Dalam salat kedua bahu laki-laki tertutup kain.
      const figur = r > 26 ? (acak() < 0.6 ? 2 : 3) : 1
      hasil.push({ lajur: undefined, s: 0, x, z, arah: Math.atan2(-x, z), ...rupa(acak, figur) })
    }
  }
  return hasil
}
