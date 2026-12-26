import { jarakPose, type Mode, type Pose, putar, selisihArah, TINGGI_MATA } from './pose.ts'
import { patuhi } from './zona.ts'

/** Pertanyaan kamera kepada dunia. Memisahkannya membuat kamera bisa diuji tanpa GPU. */
export interface Medan {
  /** Tinggi lantai di (x, z) yang bisa diinjak dari ketinggian kaki `dari`, atau undefined bila belum dimuat. */
  lantai(x: number, z: number, dari: number): number | undefined
  /** Menggeser badan dari a ke b sambil menyusuri dinding. */
  geser(ax: number, az: number, bx: number, bz: number, kaki: number): { x: number; z: number }
}

export interface Masukan {
  /** -1 sampai 1. Maju positif. */
  maju: number
  samping: number
  naik: number
  cepat: boolean
}

const JALAN = 1.4
const CEPAT = 4
const TERBANG_MIN = 5
const TERBANG_MAKS = 400
const BAWAH_TERBANG = 2
const ATAS_TERBANG = 3000
/** Batas kota yang punya terrain. */
const TEPI = { x0: -13_700, x1: 20_600, z0: -15_800, z1: 18_500 }

interface Lintasan {
  dari: Pose
  ke: Pose
  lama: number
  t: number
  /** Tinggi lengkungan supaya perpindahan jauh tidak menembus bukit. */
  lengkung: number
  selesai: (() => void) | undefined
}

const halus = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const jepit = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

export class Kendali {
  readonly pose: Pose
  readonly masukan: Masukan = { maju: 0, samping: 0, naik: 0, cepat: false }
  kurangiGerak = false
  readonly #medan: Medan
  readonly #laju = { x: 0, y: 0, z: 0 }
  readonly #menoleh = { arah: 0, sudut: 0 }
  readonly #lalu: Pose
  #lintasan: Lintasan | undefined
  #tujuan: { x: number; z: number } | undefined
  #macet = 0
  #tanahLalu = 0
  orbit = { x: 0, y: 6, z: 0, jarak: 60, min: 12, maks: 400 }

  constructor(medan: Medan, awal: Pose) {
    this.#medan = medan
    this.pose = { ...awal }
    this.#tegakkan(this.pose)
    this.#lalu = { ...this.pose }
  }

  get tinggiDiAtasTanah() {
    return Math.max(0, this.pose.y - this.#tanahLalu)
  }

  get sedangPindah() {
    return this.#lintasan !== undefined
  }

  get tujuanJalan() {
    return this.#tujuan
  }

  /** Menoleh sejauh sekian derajat. Dalam mode orbit, mengitari objek. */
  tolehkan(darah: number, dsudut: number) {
    this.#menoleh.arah = this.kurangiGerak ? 0 : darah * 0.35
    this.#menoleh.sudut = this.kurangiGerak ? 0 : dsudut * 0.35
    this.#putar(darah, dsudut)
  }

  #putar(darah: number, dsudut: number) {
    this.pose.arah = putar(this.pose.arah + darah)
    this.pose.sudut = jepit(this.pose.sudut + dsudut, this.pose.mode === 'orbit' ? -88 : -85, 85)
  }

  jalanKe(x: number, z: number) {
    if (this.pose.mode !== 'jalan') return
    this.#lintasan = undefined
    this.#tujuan = { x, z }
    this.#macet = 0
  }

  batalJalan() {
    this.#tujuan = undefined
  }

  /** Mendekat atau menjauh: orbit mengubah jarak, terbang maju atau mundur. */
  zum(faktor: number) {
    if (this.pose.mode === 'orbit') {
      this.orbit.jarak = jepit(this.orbit.jarak * faktor, this.orbit.min, this.orbit.maks)
    } else if (this.pose.mode === 'terbang') {
      const s = this.#kecepatanTerbang() * (1 - faktor) * 1.2
      const { fx, fy, fz } = this.#depan()
      this.#pindah(fx * s, fy * s, fz * s)
    }
  }

  setMode(mode: Mode) {
    if (mode === this.pose.mode) return
    const p = this.pose
    this.#tujuan = undefined
    this.#laju.x = this.#laju.y = this.#laju.z = 0
    if (mode === 'jalan') {
      const lantai = this.#medan.lantai(p.x, p.z, p.y) ?? 0
      this.pindahKe({ ...p, y: lantai + TINGGI_MATA, sudut: jepit(p.sudut, -20, 20), mode })
    } else if (mode === 'terbang') {
      this.pindahKe({ ...p, y: p.y + 45, sudut: -18, mode })
    } else {
      this.pose.mode = mode
    }
  }

  /** Perpindahan mulus 0,8 sampai 2,5 detik, atau seketika bila gerak dikurangi. */
  pindahKe(ke: Pose, { seketika = false, lama, selesai }: { seketika?: boolean; lama?: number; selesai?: () => void } = {}) {
    const tujuan = { ...ke }
    this.#tujuan = undefined
    this.#laju.x = this.#laju.y = this.#laju.z = 0
    this.#menoleh.arah = this.#menoleh.sudut = 0
    this.#tegakkan(tujuan)
    if (seketika || this.kurangiGerak) {
      Object.assign(this.pose, tujuan)
      this.#lintasan = undefined
      selesai?.()
      return
    }
    const jarak = jarakPose(this.pose, tujuan)
    this.#lintasan = {
      dari: { ...this.pose },
      ke: tujuan,
      lama: lama ?? jepit(0.8 + Math.log10(1 + jarak) * 0.55, 0.8, 2.5),
      t: 0,
      lengkung: jarak > 60 ? Math.min(jarak * 0.18, 900) : 0,
      selesai,
    }
    this.pose.mode = tujuan.mode
  }

  #depan() {
    const [a, s] = [(this.pose.arah * Math.PI) / 180, (this.pose.sudut * Math.PI) / 180]
    return { fx: Math.sin(a) * Math.cos(s), fy: Math.sin(s), fz: -Math.cos(a) * Math.cos(s) }
  }

  #kecepatanTerbang() {
    const tanah = this.#medan.lantai(this.pose.x, this.pose.z, this.pose.y) ?? 0
    return jepit((this.pose.y - tanah) * 0.55, TERBANG_MIN, TERBANG_MAKS)
  }

  #pindah(dx: number, dy: number, dz: number) {
    const p = this.pose
    if (p.mode === 'jalan') {
      const kaki = p.y - TINGGI_MATA
      const g = this.#medan.geser(p.x, p.z, p.x + dx, p.z + dz, kaki)
      p.x = g.x
      p.z = g.z
    } else {
      p.x += dx
      p.y += dy
      p.z += dz
    }
    this.#tegakkan(p)
  }

  /** Semua perubahan posisi lewat sini: batas kota, tanah, lalu zona terlarang. */
  #tegakkan(p: Pose) {
    p.x = jepit(p.x, TEPI.x0, TEPI.x1)
    p.z = jepit(p.z, TEPI.z0, TEPI.z1)
    if (p.mode === 'jalan') {
      patuhi('jalan', p)
      const lantai = this.#medan.lantai(p.x, p.z, p.y - TINGGI_MATA)
      if (lantai !== undefined) p.y = lantai + TINGGI_MATA
      return
    }
    const tanah = this.#medan.lantai(p.x, p.z, 1e4) ?? 0
    this.#tanahLalu = tanah
    p.y = jepit(p.y, tanah + BAWAH_TERBANG, tanah + ATAS_TERBANG)
    patuhi('terbang', p)
  }

  /** Maju satu langkah waktu. Mengembalikan true bila kamera berubah. */
  langkah(dt: number): boolean {
    const p = this.pose
    // Dibandingkan dengan langkah sebelumnya, supaya perpindahan seketika di antaranya ikut terhitung.
    const lalu = this.#lalu
    if (this.#lintasan) this.#ikutiLintasan(dt)
    else if (p.mode === 'orbit') this.#mengorbit()
    else this.#bergerak(dt)

    // Sisa ayunan menoleh yang meluruh cepat, supaya gerak terasa berbobot.
    const m = this.#menoleh
    if (Math.abs(m.arah) + Math.abs(m.sudut) > 0.002 && !this.#lintasan) {
      this.#putar(m.arah, m.sudut)
      const luruh = Math.exp(-dt * 14)
      m.arah *= luruh
      m.sudut *= luruh
    }
    const berubah =
      p.mode !== lalu.mode ||
      Math.abs(p.x - lalu.x) + Math.abs(p.y - lalu.y) + Math.abs(p.z - lalu.z) > 1e-5 ||
      Math.abs(selisihArah(lalu.arah, p.arah)) + Math.abs(p.sudut - lalu.sudut) > 1e-4 ||
      this.#lintasan !== undefined
    Object.assign(lalu, p)
    return berubah
  }

  #ikutiLintasan(dt: number) {
    const l = this.#lintasan!
    l.t = Math.min(1, l.t + dt / l.lama)
    const k = halus(l.t)
    const p = this.pose
    p.x = l.dari.x + (l.ke.x - l.dari.x) * k
    p.z = l.dari.z + (l.ke.z - l.dari.z) * k
    p.y = l.dari.y + (l.ke.y - l.dari.y) * k + Math.sin(Math.PI * k) * l.lengkung
    p.arah = putar(l.dari.arah + selisihArah(l.dari.arah, l.ke.arah) * k)
    p.sudut = l.dari.sudut + (l.ke.sudut - l.dari.sudut) * k
    if (l.t < 1) {
      // Di tengah jalan kamera berada di udara, jadi aturan terbang yang berlaku.
      const lewat = { ...p }
      if (l.lengkung > 0) {
        const tanah = this.#medan.lantai(p.x, p.z, 1e4) ?? 0
        lewat.y = Math.max(lewat.y, Math.min(tanah + BAWAH_TERBANG, lewat.y + 400))
      }
      patuhi('jalan', lewat)
      Object.assign(p, { x: lewat.x, y: lewat.y, z: lewat.z })
      return
    }
    Object.assign(p, l.ke)
    this.#lintasan = undefined
    this.#tegakkan(p)
    l.selesai?.()
  }

  #mengorbit() {
    const o = this.orbit
    const { maju, samping, naik } = this.masukan
    if (maju) o.jarak = jepit(o.jarak * (1 - maju * 0.02), o.min, o.maks)
    if (samping || naik) this.#putar(samping * 0.8, -naik * 0.6)
    const { fx, fy, fz } = this.#depan()
    this.pose.x = o.x - fx * o.jarak
    this.pose.y = o.y - fy * o.jarak
    this.pose.z = o.z - fz * o.jarak
    const sebelum = { ...this.pose }
    this.#tegakkan(this.pose)
    // Bila didorong tanah atau zona, tetap memandang objeknya.
    if (jarakPose(sebelum, this.pose) > 0.01) {
      const [dx, dy, dz] = [o.x - this.pose.x, o.y - this.pose.y, o.z - this.pose.z]
      this.pose.arah = putar((Math.atan2(dx, -dz) * 180) / Math.PI)
      this.pose.sudut = (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI
    }
  }

  #bergerak(dt: number) {
    const p = this.pose
    const m = this.masukan
    let { maju, samping } = m
    let batasLaju = Infinity
    const a = (p.arah * Math.PI) / 180
    let [ax, az] = [Math.sin(a), -Math.cos(a)]
    if (maju || samping || m.naik) this.#tujuan = undefined
    if (this.#tujuan) {
      const [dx, dz] = [this.#tujuan.x - p.x, this.#tujuan.z - p.z]
      const sisa = Math.hypot(dx, dz)
      if (sisa < 0.06) this.#tujuan = undefined
      else {
        ;[ax, az] = [dx / sisa, dz / sisa]
        maju = 1
        samping = 0
        // Jauh boleh lebih cepat, dan melambat saat hampir sampai.
        batasLaju = Math.max(0.25, sisa * 2.2)
      }
    }
    const terbang = p.mode === 'terbang'
    const cepatOtomatis = this.#tujuan !== undefined && batasLaju > 30
    const penuh = terbang ? this.#kecepatanTerbang() * (m.cepat ? 2.5 : 1) : m.cepat || cepatOtomatis ? CEPAT : JALAN
    const laju = Math.min(penuh, batasLaju)
    const panjang = Math.max(1, Math.hypot(maju, samping))
    const sudut = (p.sudut * Math.PI) / 180
    const datar = terbang ? Math.cos(sudut) : 1
    const sasaran = {
      x: ((ax * maju * datar - az * samping) / panjang) * laju,
      y: terbang ? ((Math.sin(sudut) * maju) / panjang + m.naik) * laju : 0,
      z: ((az * maju * datar + ax * samping) / panjang) * laju,
    }
    const v = this.#laju
    const k = 1 - Math.exp(-dt * (terbang ? 5 : 9))
    v.x += (sasaran.x - v.x) * k
    v.y += (sasaran.y - v.y) * k
    v.z += (sasaran.z - v.z) * k
    if (Math.hypot(v.x, v.y, v.z) < 0.004) {
      v.x = v.y = v.z = 0
      return
    }
    const [x0, z0] = [p.x, p.z]
    this.#pindah(v.x * dt, v.y * dt, v.z * dt)
    if (this.#tujuan) {
      // Terhalang dinding lebih dari setengah detik: berhenti, jangan menggosok dinding.
      this.#macet = Math.hypot(p.x - x0, p.z - z0) < Math.hypot(v.x, v.z) * dt * 0.2 ? this.#macet + dt : 0
      if (this.#macet > 0.5) this.#tujuan = undefined
    }
  }
}
