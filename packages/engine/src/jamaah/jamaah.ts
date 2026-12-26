import {
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  type HemisphereLight,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Int8BufferAttribute,
  LessDepth,
  Mesh,
  Vector3,
} from 'three'
import { attribute, cameraViewMatrix, cos, float, Fn, max, mix, normalLocal, positionLocal, sin, smoothstep, step, uniform, uv, vec3 } from 'three/tsl'
import { MeshStandardNodeMaterial, type Node } from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import type { BahanLandmark } from '../dunia/bahan-landmark.ts'
import { FIGUR, type Orang, saf, tawaf } from './lintasan.ts'

export type Kerumunan = 'kosong' | 'lengang' | 'ramai'

const TINGKAT = 4
/** Jarak paling jauh tiap tingkat rincian, dalam meter. */
const BATAS = [4.5, 12, 30, Infinity]
/** Di luar jarak ini orang-orangnya lebih kecil dari satu piksel. */
const TAMPAK_M = 900
/** Orang menyingkir bila kamera berada sedekat ini. */
const LEGA = 1.15
const LANGKAH_M = 1.32
const LACI = 48

/** Abaya: hitam paling banyak, lalu warna gelap dan pucat. Nomor 0 kain ihram. */
const KAIN = ['#f4f1ea', '#141315', '#17181d', '#232029', '#2f3440', '#5a5048', '#a59a8b', '#d8d0c2'].map((c) => new Color(c))

const padat = (isi: Float32Array, n: number) => new Int8BufferAttribute(Int8Array.from(isi, (v) => Math.round(v * 127)), n, true)

class Kelompok {
  readonly mesh: Mesh[]
  readonly #geometri: InstancedBufferGeometry
  readonly #tempat: InstancedBufferAttribute
  readonly #rupa: InstancedBufferAttribute
  readonly #gaya: InstancedBufferAttribute
  n = 0

  constructor(g: BufferGeometry, muat: number, bahan: MeshStandardNodeMaterial[], tingkat: number) {
    const i = new InstancedBufferGeometry()
    for (const [nama, a] of Object.entries(g.attributes)) i.setAttribute(nama, a)
    i.setIndex(g.index)
    const larik = (k: number) => new InstancedBufferAttribute(new Float32Array(muat * k), k).setUsage(DynamicDrawUsage)
    i.setAttribute('iTempat', (this.#tempat = larik(4)))
    i.setAttribute('iRupa', (this.#rupa = larik(4)))
    i.setAttribute('iGaya', (this.#gaya = larik(2)))
    i.instanceCount = 0
    this.#geometri = i
    this.mesh = bahan.map((b, j) => {
      const m = new Mesh(i, b)
      m.frustumCulled = false
      m.receiveShadow = true
      // Orang sebelum lantai dan bangunan, bayangannya sesudah lantai.
      m.renderOrder = j === 0 ? tingkat - TINGKAT : 1
      return m
    })
  }

  tambah(o: Orang, x: number, z: number, arah: number, fase: number, gerak: number) {
    const i = this.n++
    const [t, r, g] = [this.#tempat.array, this.#rupa.array, this.#gaya.array]
    t[i * 4] = x
    t[i * 4 + 1] = z
    t[i * 4 + 2] = arah
    t[i * 4 + 3] = fase
    const k = KAIN[o.kain]!
    r[i * 4] = k.r
    r[i * 4 + 1] = k.g
    r[i * 4 + 2] = k.b
    r[i * 4 + 3] = o.kulit
    g[i * 2] = o.tinggi
    g[i * 2 + 1] = gerak
  }

  kirim() {
    this.#geometri.instanceCount = this.n
    if (this.n === 0) return
    for (const a of [this.#tempat, this.#rupa, this.#gaya]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, this.n * a.itemSize)
      a.needsUpdate = true
    }
  }

  dispose() {
    this.#geometri.dispose()
  }
}

/** Posisi titik figur setelah melangkah, dihadapkan, dan diletakkan di Mataf. */
function gerakkan() {
  const tempat = attribute<'vec4'>('iTempat', 'vec4')
  const gaya = attribute<'vec2'>('iGaya', 'vec2')
  const putar = (p: Node<'vec3'>) => {
    const [c, s] = [cos(tempat.z), sin(tempat.z)]
    return vec3(p.x.mul(c).sub(p.z.mul(s)), p.y, p.x.mul(s).add(p.z.mul(c)))
  }
  const ikut = uv().x.mul(2).sub(1)
  const fase = tempat.w
  const posisi = Fn(() => {
    const p = positionLocal.mul(gaya.x).toVar()
    p.z.subAssign(ikut.mul(sin(fase)).mul(0.3).mul(gaya.y))
    const naik = max(cos(fase).mul(ikut), 0).mul(uv().y).mul(0.085)
    const badan = sin(fase).abs().oneMinus().mul(0.022)
    p.y.addAssign(naik.add(badan).mul(gaya.y))
    const q = putar(p)
    return vec3(q.x.add(tempat.x), q.y, q.z.add(tempat.y))
  })
  return { posisi, putar }
}

function bahanOrang(landmark: BahanLandmark): MeshStandardNodeMaterial {
  const { posisi, putar } = gerakkan()
  const rupa = attribute<'vec4'>('iRupa', 'vec4')
  const c = attribute<'vec4'>('color', 'vec4')
  const m = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.92 })
  m.name = 'jamaah'
  m.positionNode = posisi()
  m.normalNode = putar(normalLocal).toVarying().normalize().transformDirection(cameraViewMatrix)
  const kulit = mix(vec3(0.5, 0.3, 0.185), vec3(0.085, 0.045, 0.028), rupa.w)
  // Dihitung per piksel, jadi batas kain dan kulit tajam walau segitiganya besar.
  const [diKain, diKulit] = [step(c.w, 0.25), step(0.25, c.w).mul(step(c.w, 0.75))]
  // Bagian bawah lebih gelap karena terhalang badan sendiri dan orang di sekelilingnya.
  const teduh = mix(0.62, 1, smoothstep(0, 0.9, positionLocal.y))
  const albedo = c.rgb.mul(mix(mix(vec3(1), rupa.rgb, diKain), kulit, diKulit)).mul(teduh).mul(0.86)
  m.colorNode = albedo
  m.emissiveNode = landmark.terangi(albedo)
  return m
}

function bahanBayangan(landmark: BahanLandmark, sekitar: HemisphereLight, arah: Node<'vec3'>): MeshStandardNodeMaterial {
  const { posisi } = gerakkan()
  const m = landmark.lantaiTeduh(sekitar)
  m.depthFunc = LessDepth
  m.positionNode = Fn(() => {
    const p = posisi()
    const datar = p.xz.sub(arah.xz.div(arah.y).mul(p.y))
    return vec3(datar.x, float(0.012), datar.y)
  })()
  return m
}

/** Jamaah di Mataf. Letak dihitung di CPU, langkah kakinya di shader. */
export class Jamaah {
  readonly grup = new Group()
  readonly #arahMatahari = uniform(new Vector3(0, 1, 0))
  readonly #bahan: MeshStandardNodeMaterial[]
  #kelompok: Kelompok[][] = []
  #geometri: BufferGeometry[][] = []
  #orang: Orang[] = []
  #muat = 0
  #berdiri = false
  /** Orang yang terlihat, dikelompokkan menurut jarak supaya digambar dari yang terdekat. */
  #laci = new Int32Array(0)
  readonly #isiLaci = new Uint32Array(LACI + 1)
  #letak = new Float32Array(0)
  readonly #p = { x: 0, z: 0, arah: 0 }

  constructor(landmark: BahanLandmark, sekitar: HemisphereLight) {
    this.grup.name = 'jamaah'
    this.#bahan = [bahanOrang(landmark), bahanBayangan(landmark, sekitar, this.#arahMatahari)]
  }

  async muat(url: string): Promise<void> {
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
    scene.updateMatrixWorld(true)
    this.#geometri = FIGUR.map((nama) =>
      Array.from({ length: TINGKAT }, (_, r) => {
        const o = scene.getObjectByName(`${nama}-${r}`) as Mesh
        const g = o.geometry
        // Berkasnya terkuantisasi; posisinya dikembalikan ke meter supaya skala simpul bisa diabaikan.
        const urai = (dari: string, k: number, lebar = k) => {
          const a = g.getAttribute(dari)
          const isi = new Float32Array(a.count * lebar)
          for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) isi[i * lebar + j] = a.getComponent(i, j)
          return isi
        }
        // Sisanya dipadatkan: ribuan orang berarti ratusan ribu simpul yang dibaca tiap frame.
        const hasil = new BufferGeometry()
        hasil.setIndex(g.index)
        hasil.setAttribute('position', new Float32BufferAttribute(urai('position', 3), 3))
        hasil.setAttribute('normal', padat(urai('normal', 3, 4), 4))
        hasil.setAttribute('color', padat(urai('color', 4), 4))
        hasil.setAttribute('uv', padat(urai('uv', 2), 2))
        hasil.getAttribute('position').applyMatrix4(o.matrixWorld)
        g.dispose()
        return hasil
      }),
    )
  }

  get siap() {
    return this.#geometri.length > 0
  }

  get jumlah() {
    return this.#orang.length
  }

  /** Mengganti isi Mataf. `berdiri` berarti saf salat, selain itu tawaf. */
  atur(jumlah: number, berdiri: boolean) {
    if (!this.siap) return
    this.#berdiri = berdiri
    this.#orang = jumlah === 0 ? [] : berdiri ? saf(jumlah) : tawaf(jumlah)
    this.#laci = new Int32Array(this.#orang.length * 2)
    this.#letak = new Float32Array(this.#orang.length * 6)
    if (this.#orang.length > this.#muat) {
      this.#buangKelompok()
      this.#muat = Math.ceil(this.#orang.length * 1.02)
      this.#kelompok = this.#geometri.map((tingkat) => tingkat.map((g, r) => new Kelompok(g, this.#muat, this.#bahan, r)))
      for (const k of this.#kelompok.flat()) this.grup.add(...k.mesh)
    }
  }

  /**
   * Meletakkan orang-orang yang terlihat. Mengembalikan benar bila ada yang bergerak di layar, jadi
   * frame berikutnya perlu digambar.
   */
  perbarui(detik: number, kamera: { x: number; y: number; z: number }, pandang: Vector3, cosTepi: number, matahari: Vector3, adaMatahari: boolean): boolean {
    const jauh = Math.hypot(kamera.x, kamera.y, kamera.z)
    this.grup.visible = this.#orang.length > 0 && jauh < TAMPAK_M
    if (!this.grup.visible) return false
    this.#arahMatahari.value.copy(matahari)
    for (const f of this.#kelompok) for (const k of f) k.n = 0
    const p = this.#p
    const [laci, isi, letak] = [this.#laci, this.#isiLaci.fill(0), this.#letak]
    let tampak = 0
    for (const [i, o] of this.#orang.entries()) {
      let gerak = 0
      let fase = o.fase
      if (o.lajur) {
        const s = o.s + o.lajur.laju * detik
        o.lajur.titik(s, p)
        gerak = 0.62 + o.lajur.laju * 0.4
        fase += (s / LANGKAH_M) * Math.PI * 2
      } else {
        p.x = o.x
        p.z = o.z
        p.arah = o.arah
      }
      let [dx, dz] = [p.x - kamera.x, p.z - kamera.z]
      const dy = 0.9 - kamera.y
      let d = Math.hypot(dx, dy, dz)
      if (d > 4 && (dx * pandang.x + dy * pandang.y + dz * pandang.z) / d < cosTepi) continue
      const datar = Math.hypot(dx, dz)
      if (datar < LEGA && kamera.y < 3) {
        const k = datar < 0.05 ? 1 : LEGA / datar
        dx = datar < 0.05 ? LEGA : dx * k
        dz *= k
        p.x = kamera.x + dx
        p.z = kamera.z + dz
        d = LEGA
      }
      let r = 0
      while (d > BATAS[r]!) r++
      letak.set([p.x, p.z, p.arah, fase, gerak, r], tampak * 6)
      const l = Math.min(LACI - 1, Math.floor(Math.sqrt(d) * 4))
      laci[tampak * 2] = i
      laci[tampak * 2 + 1] = l
      isi[l + 1]!++
      tampak++
    }
    // Yang dekat digambar lebih dulu, jadi yang tertutup tidak perlu diwarnai.
    for (let l = 0; l < LACI; l++) isi[l + 1]! += isi[l]!
    const urut = new Int32Array(tampak)
    for (let k = 0; k < tampak; k++) urut[isi[laci[k * 2 + 1]!]!++] = k
    for (const k of urut) {
      const o = this.#orang[laci[k * 2]!]!
      const j = k * 6
      this.#kelompok[o.figur]![letak[j + 5]!]!.tambah(o, letak[j]!, letak[j + 1]!, letak[j + 2]!, letak[j + 3]!, letak[j + 4]!)
    }
    for (const f of this.#kelompok) {
      for (const k of f) {
        k.kirim()
        k.mesh[1]!.visible = adaMatahari
      }
    }
    return tampak > 0 && !this.#berdiri
  }

  #buangKelompok() {
    for (const k of this.#kelompok.flat()) {
      this.grup.remove(...k.mesh)
      k.dispose()
    }
    this.#kelompok = []
  }

  dispose() {
    this.#buangKelompok()
    for (const g of this.#geometri.flat()) g.dispose()
    for (const b of this.#bahan) b.dispose()
    this.grup.removeFromParent()
  }
}
