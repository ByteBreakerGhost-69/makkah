import { Box3, type BufferGeometry, type Mesh, type Object3D, Vector3 } from 'three'
import type { WorldPosition } from '@makkah/geo'

const SEL = 48
const v = new Vector3()

/**
 * Pencari tinggi untuk satu mesh yang hampir datar. Segitiganya dibagi ke kisi mendatar, jadi satu
 * pertanyaan cukup memeriksa beberapa segitiga, bukan puluhan ribu seperti raycast biasa.
 */
export class KisiTinggi {
  readonly #titik: Float64Array
  readonly #segitiga: Uint32Array
  readonly #awal: Uint32Array
  readonly #isi: Uint32Array
  readonly #x0: number
  readonly #z0: number
  readonly #lebar: number
  readonly #dalam: number

  constructor(mesh: Mesh, asal: WorldPosition) {
    const g = mesh.geometry as BufferGeometry
    const posisi = g.getAttribute('position')
    const n = posisi.count
    const titik = new Float64Array(n * 3)
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(posisi, i).applyMatrix4(mesh.matrixWorld)
      const [x, z] = [v.x + asal.x, v.z + asal.z]
      titik[i * 3] = x
      titik[i * 3 + 1] = v.y + asal.y
      titik[i * 3 + 2] = z
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      z0 = Math.min(z0, z)
      z1 = Math.max(z1, z)
    }
    this.#titik = titik
    this.#x0 = x0
    this.#z0 = z0
    this.#lebar = Math.max(1e-6, x1 - x0)
    this.#dalam = Math.max(1e-6, z1 - z0)

    const indeks = g.index
    const m = (indeks ? indeks.count : n) / 3
    const segitiga = new Uint32Array(m * 3)
    const hitung = new Uint32Array(SEL * SEL + 1)
    let pakai = 0
    for (let t = 0; t < m; t++) {
      const [a, b, c] = [0, 1, 2].map((k) => (indeks ? indeks.getX(t * 3 + k) : t * 3 + k)) as [number, number, number]
      const luas = (titik[b * 3]! - titik[a * 3]!) * (titik[c * 3 + 2]! - titik[a * 3 + 2]!) - (titik[c * 3]! - titik[a * 3]!) * (titik[b * 3 + 2]! - titik[a * 3 + 2]!)
      // Rok dan dinding tegak tidak bisa diinjak, begitu pula langit-langit yang menghadap ke bawah.
      if (luas > -1e-7) continue
      segitiga.set([a, b, c], pakai * 3)
      this.#tiapSel(a, b, c, (s) => hitung[s + 1]!++)
      pakai++
    }
    for (let s = 0; s < SEL * SEL; s++) hitung[s + 1]! += hitung[s]!
    const isi = new Uint32Array(hitung[SEL * SEL]!)
    const letak = hitung.slice()
    for (let t = 0; t < pakai; t++) {
      this.#tiapSel(segitiga[t * 3]!, segitiga[t * 3 + 1]!, segitiga[t * 3 + 2]!, (s) => {
        isi[letak[s]!++] = t
      })
    }
    this.#segitiga = segitiga.slice(0, pakai * 3)
    this.#awal = hitung
    this.#isi = isi
  }

  #kolom(x: number) {
    return Math.min(SEL - 1, Math.max(0, Math.floor(((x - this.#x0) / this.#lebar) * SEL)))
  }

  #baris(z: number) {
    return Math.min(SEL - 1, Math.max(0, Math.floor(((z - this.#z0) / this.#dalam) * SEL)))
  }

  #tiapSel(a: number, b: number, c: number, f: (sel: number) => void) {
    const t = this.#titik
    const [xa, xb, xc, za, zb, zc] = [t[a * 3]!, t[b * 3]!, t[c * 3]!, t[a * 3 + 2]!, t[b * 3 + 2]!, t[c * 3 + 2]!]
    const k1 = this.#kolom(Math.max(xa, xb, xc))
    const b1 = this.#baris(Math.max(za, zb, zc))
    for (let i = this.#baris(Math.min(za, zb, zc)); i <= b1; i++) {
      for (let j = this.#kolom(Math.min(xa, xb, xc)); j <= k1; j++) f(i * SEL + j)
    }
  }

  /** Permukaan tertinggi di (x, z) yang tidak lebih tinggi dari `batas`. */
  tinggi(x: number, z: number, batas: number): number | undefined {
    if (x < this.#x0 || z < this.#z0 || x > this.#x0 + this.#lebar || z > this.#z0 + this.#dalam) return undefined
    const s = this.#baris(z) * SEL + this.#kolom(x)
    const [t, g] = [this.#titik, this.#segitiga]
    let hasil: number | undefined
    for (let i = this.#awal[s]!; i < this.#awal[s + 1]!; i++) {
      const p = this.#isi[i]! * 3
      const [a, b, c] = [g[p]! * 3, g[p + 1]! * 3, g[p + 2]! * 3]
      const [ax, az] = [t[a]!, t[a + 2]!]
      const [ux, uz, wx, wz] = [t[b]! - ax, t[b + 2]! - az, t[c]! - ax, t[c + 2]! - az]
      const det = ux * wz - wx * uz
      const [px, pz] = [x - ax, z - az]
      const m = (px * wz - wx * pz) / det
      const n = (ux * pz - px * uz) / det
      if (m < -1e-6 || n < -1e-6 || m + n > 1 + 1e-6) continue
      const y = t[a + 1]! + (t[b + 1]! - t[a + 1]!) * m + (t[c + 1]! - t[a + 1]!) * n
      if (y <= batas && (hasil === undefined || y > hasil)) hasil = y
    }
    return hasil
  }
}

interface Calon {
  readonly mesh: Mesh
  readonly kotak: Box3
  kisi?: KisiTinggi
}

/** Tinggi tanah dari petak yang sedang tampil. Kisi sebuah mesh baru dibuat saat ada yang menanyakan titik di dalamnya. */
export class Tanah {
  readonly #tampak = new Map<Object3D, Calon[] | undefined>()
  readonly #asal: () => WorldPosition
  readonly #pilih: (mesh: Mesh) => boolean

  constructor(asal: () => WorldPosition, pilih: (mesh: Mesh) => boolean = () => true) {
    this.#asal = asal
    this.#pilih = pilih
  }

  atur(petak: Object3D, tampak: boolean) {
    if (!tampak) this.#tampak.delete(petak)
    else if (!this.#tampak.has(petak)) this.#tampak.set(petak, undefined)
  }

  tinggi(x: number, z: number, batas = Infinity): number | undefined {
    let hasil: number | undefined
    const asal = this.#asal()
    for (const [petak, ada] of this.#tampak) {
      let calon = ada
      if (!calon) {
        calon = []
        petak.updateWorldMatrix(true, true)
        petak.traverse((o) => {
          if (!(o as Mesh).isMesh || !this.#pilih(o as Mesh)) return
          const kotak = new Box3().setFromObject(o)
          kotak.translate(new Vector3(asal.x, asal.y, asal.z))
          calon!.push({ mesh: o as Mesh, kotak })
        })
        this.#tampak.set(petak, calon)
      }
      for (const c of calon) {
        const { min, max } = c.kotak
        if (x < min.x || x > max.x || z < min.z || z > max.z) continue
        if (!c.kisi) {
          c.mesh.updateWorldMatrix(true, false)
          c.kisi = new KisiTinggi(c.mesh, asal)
        }
        const y = c.kisi.tinggi(x, z, batas)
        if (y !== undefined && (hasil === undefined || y > hasil)) hasil = y
      }
    }
    return hasil
  }
}
