/*
 * Hamburan atmosfer satu kali pantul ditambah taksiran pantulan berulang, dihitung di CPU.
 * Hasilnya peta langit kecil (azimut terhadap matahari x ketinggian) yang dibaca shader langit dan kabut,
 * jadi cakrawala, kabut, dan cahaya sekitar selalu berasal dari perhitungan yang sama.
 */

export type Warna = [number, number, number]

const RB = 6_360_000
const RA = 6_440_000
const HR = 8000
const HM = 1200
/** Koefisien hamburan per meter di permukaan laut untuk merah, hijau, dan biru. */
const BR: Warna = [5.802e-6, 13.558e-6, 33.1e-6]
const BO: Warna = [0.65e-6, 1.881e-6, 0.085e-6]
const G = 0.76
export const LEBAR = 48
export const TINGGI = 64
const LANGKAH = 16
const NT_H = 24
const NT_MU = 48

const jepit = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

/** Debu gurun menyerap biru lebih banyak daripada merah, sehingga cakrawala Makkah kekuningan. */
function debuKe(debu: number): { sebar: Warna; padam: Warna } {
  // 0,35 kira-kira kedalaman optik 0,2, hari biasa di Makkah; 1 adalah badai debu ringan.
  const s = 8e-6 + 4.6e-4 * debu
  return { sebar: [s, s * 0.93, s * 0.78], padam: [s * 1.06, s * 1.09, s * 1.16] }
}

const ozon = (h: number) => Math.max(0, 1 - Math.abs(h - 25_000) / 15_000)

function jarakKeluar(r: number, mu: number): number {
  return -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RA * RA))
}
const kenaBumi = (r: number, mu: number) => mu < 0 && r * r * (mu * mu - 1) + RB * RB >= 0

export class Atmosfer {
  readonly #debu: number
  readonly #sebar: Warna
  readonly #padam: Warna
  readonly #tabel: Float64Array

  constructor(debu: number) {
    this.#debu = debu
    const d = debuKe(debu)
    this.#sebar = d.sebar
    this.#padam = d.padam
    this.#tabel = this.#hitungTabel()
  }

  get debu() {
    return this.#debu
  }

  #hitungTabel() {
    const t = new Float64Array(NT_H * NT_MU * 3)
    for (let i = 0; i < NT_H; i++) {
      const r = RB + 1 + ((i / (NT_H - 1)) ** 2) * (RA - RB - 2)
      for (let j = 0; j < NT_MU; j++) {
        const mu = this.#muDari(j / (NT_MU - 1))
        const panjang = jarakKeluar(r, mu)
        let [dr, dm, dz] = [0, 0, 0]
        for (let k = 0; k < 24; k++) {
          const s = ((k + 0.5) / 24) * panjang
          const h = Math.max(0, Math.sqrt(r * r + s * s + 2 * r * s * mu) - RB)
          dr += Math.exp(-h / HR)
          dm += Math.exp(-h / HM)
          dz += ozon(h)
        }
        const ds = panjang / 24
        for (let c = 0; c < 3; c++) {
          const tau = (dr * BR[c]! + dm * this.#padam[c]! + dz * BO[c]!) * ds
          t[(i * NT_MU + j) * 3 + c] = kenaBumi(r, mu) ? 0 : Math.exp(-tau)
        }
      }
    }
    return t
  }

  /** Lebih rapat di sekitar cakrawala, tempat nilainya berubah cepat. */
  #muDari(u: number) {
    const x = u * 2 - 1
    return Math.sign(x) * x * x
  }

  /** Sisa cahaya matahari setelah menembus atmosfer dari ketinggian h ke arah mu. */
  tembus(h: number, mu: number, hasil: Warna): Warna {
    const y = Math.sqrt(jepit(h / (RA - RB), 0, 1)) * (NT_H - 1)
    const x = ((Math.sign(mu) * Math.sqrt(Math.abs(jepit(mu, -1, 1))) + 1) / 2) * (NT_MU - 1)
    const [i, j] = [Math.min(NT_H - 2, Math.floor(y)), Math.min(NT_MU - 2, Math.floor(x))]
    const [fy, fx] = [y - i, x - j]
    const t = this.#tabel
    for (let c = 0; c < 3; c++) {
      const p = (i * NT_MU + j) * 3 + c
      const q = p + NT_MU * 3
      hasil[c] =
        (t[p]! * (1 - fx) + t[p + 3]! * fx) * (1 - fy) + (t[q]! * (1 - fx) + t[q + 3]! * fx) * fy
    }
    return hasil
  }

  /** Radiansi langit untuk matahari berintensitas satu. */
  langit(tinggiPandang: number, azimutBeda: number, tinggiMatahari: number, hasil: Warna): Warna {
    const r0 = RB + 300
    const mu = Math.sin(tinggiPandang)
    const mus = Math.sin(tinggiMatahari)
    const nu = mu * mus + Math.cos(tinggiPandang) * Math.cos(tinggiMatahari) * Math.cos(azimutBeda)
    const fR = (3 / (16 * Math.PI)) * (1 + nu * nu)
    const fM =
      ((3 / (8 * Math.PI)) * (1 - G * G) * (1 + nu * nu)) / ((2 + G * G) * (1 + G * G - 2 * G * nu) ** 1.5)
    let panjang = jarakKeluar(r0, mu)
    if (kenaBumi(r0, mu)) panjang = -r0 * mu - Math.sqrt(r0 * r0 * (mu * mu - 1) + RB * RB)
    panjang = Math.min(panjang, 400_000)
    const tau: Warna = [0, 0, 0]
    const matahari: Warna = [0, 0, 0]
    hasil[0] = hasil[1] = hasil[2] = 0
    let sLalu = 0
    for (let k = 1; k <= LANGKAH; k++) {
      const s = panjang * (k / LANGKAH) ** 2.2
      const ds = s - sLalu
      const sm = (s + sLalu) / 2
      sLalu = s
      const r = Math.sqrt(r0 * r0 + sm * sm + 2 * r0 * sm * mu)
      const h = Math.max(0, r - RB)
      const mus2 = (r0 * mus + sm * nu) / r
      const dr = Math.exp(-h / HR)
      const dm = Math.exp(-h / HM)
      const dz = ozon(h)
      this.tembus(h, mus2, matahari)
      // Pantulan berulang: cahaya yang sudah tersebar tetap menerangi udara walau matahari terbenam.
      const ulang = 0.055 * jepit((mus2 + 0.12) / 0.3, 0, 1) ** 1.5
      for (let c = 0; c < 3; c++) {
        const sR = dr * BR[c]!
        const sM = dm * this.#sebar[c]!
        const padam = sR + dm * this.#padam[c]! + dz * BO[c]!
        const t = Math.exp(-(tau[c]! + padam * ds * 0.5))
        hasil[c]! += t * ds * (matahari[c]! * (sR * fR + sM * fM) + (sR + sM) * ulang)
        tau[c]! += padam * ds
      }
    }
    return hasil
  }

  /** Mengisi peta RGBA. Kolom = beda azimut 0 sampai pi, baris = ketinggian -90 sampai 90 derajat. */
  isiPeta(tinggiMatahari: number, peta: Float32Array): void {
    const w: Warna = [0, 0, 0]
    // Di bawah cakrawala dipakai warna cakrawala; tanah asli menutupinya, kecuali di tepi dunia.
    const tengah = TINGGI / 2
    for (let j = tengah; j < TINGGI; j++) {
      const v = (j / (TINGGI - 1)) * 2 - 1
      const el = v * v * (Math.PI / 2)
      for (let i = 0; i < LEBAR; i++) {
        this.langit(Math.max(el, 0.004), (i / (LEBAR - 1)) * Math.PI, tinggiMatahari, w)
        const p = (j * LEBAR + i) * 4
        peta[p] = w[0]
        peta[p + 1] = w[1]
        peta[p + 2] = w[2]
        peta[p + 3] = 1
      }
    }
    const baris = LEBAR * 4
    for (let j = 0; j < tengah; j++) peta.copyWithin(j * baris, tengah * baris, (tengah + 1) * baris)
  }

  /** Irradiansi langit pada bidang datar menghadap atas, dari peta yang sudah terisi. */
  static irradiansi(peta: Float32Array): Warna {
    const e: Warna = [0, 0, 0]
    for (let j = TINGGI / 2; j < TINGGI; j++) {
      const v = (j / (TINGGI - 1)) * 2 - 1
      const el = v * v * (Math.PI / 2)
      const bobot = Math.sin(el) * Math.cos(el) * (2 * v * (Math.PI / 2)) * (2 / (TINGGI - 1))
      for (let i = 0; i < LEBAR; i++) {
        const p = (j * LEBAR + i) * 4
        for (let c = 0; c < 3; c++) e[c]! += (peta[p + c]! * bobot * 2 * Math.PI) / LEBAR
      }
    }
    return e
  }
}
