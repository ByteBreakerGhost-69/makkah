import { Matrix4, Object3D, Vector3, type DirectionalLight, type LightShadow } from 'three'
import { ShadowBaseNode } from 'three/webgpu'
import { Fn, float, If, length, mix, positionWorld, shadow, smoothstep, uniform, vec3 } from 'three/tsl'

class Kaskade extends Object3D {
  readonly target = new Object3D()
  readonly #setengah: number
  readonly pusat = uniform(new Vector3())
  shadow!: LightShadow
  /** Arah cahaya saat peta terakhir digambar. */
  readonly arah = new Vector3()
  kotor = true

  constructor(setengah: number) {
    super()
    this.#setengah = setengah
    this.castShadow = true
  }

  get setengah() {
    return this.#setengah
  }
}

const kanan = new Vector3()
const atas = new Vector3()
const tuju = new Vector3()
const matriks = new Matrix4()

/**
 * Kaskade bayangan berpusat di dekat kamera, seperti clipmap. Tiap peta hanya digambar ulang bila
 * pusatnya bergeser cukup jauh atau matahari bergerak. Dunia ini hampir seluruhnya diam, jadi
 * kebanyakan frame tidak menggambar bayangan sama sekali.
 */
export class KaskadeBayangan extends ShadowBaseNode {
  readonly #kaskade: Kaskade[]
  readonly #lampu: DirectionalLight
  #simpul: ReturnType<typeof shadow>[] = []

  constructor(lampu: DirectionalLight, setengah: readonly number[], ukuranPeta: number) {
    super(lampu)
    this.#lampu = lampu
    this.#kaskade = setengah.map((s) => {
      const k = new Kaskade(s)
      const b = lampu.shadow.clone()
      b.mapSize.set(ukuranPeta, ukuranPeta)
      b.autoUpdate = false
      const kamera = b.camera
      kamera.left = kamera.bottom = -s
      kamera.right = kamera.top = s
      kamera.near = 1
      kamera.far = 2 * this.#mundur(s)
      kamera.updateProjectionMatrix()
      // Satu texel di peta ini sekian meter; geser penerima sepanjang normal supaya tidak berbintik.
      const texel = (2 * s) / ukuranPeta
      b.normalBias = texel * 1.4
      b.bias = -texel / kamera.far
      b.radius = 1.6
      k.shadow = b
      return k
    })
  }

  /** Menara jam setinggi 601 m harus tetap membayangi, jadi lampu ditaruh cukup jauh. */
  #mundur(setengah: number) {
    return Math.max(setengah * 2, 1600)
  }

  pasang(induk: Object3D) {
    for (const k of this.#kaskade) induk.add(k, k.target)
  }

  tandaiKotor() {
    for (const k of this.#kaskade) k.kotor = true
  }

  /**
   * Dipanggil sekali per frame sebelum render, di koordinat lokal origin mengambang.
   * Mengembalikan true bila ada peta yang perlu digambar.
   */
  perbarui(kamera: Vector3, pandang: Vector3, arahCahaya: Vector3, sekaligus: boolean): boolean {
    let digambar = 0
    for (const [i, k] of this.#kaskade.entries()) {
      const s = k.setengah
      tuju.copy(kamera).addScaledVector(pandang, s * 0.45)
      const geser = tuju.distanceTo(k.pusat.value)
      const putar = k.arah.dot(arahCahaya)
      const perlu = k.kotor || geser > s * 0.22 || putar < 0.9999995
      if (!perlu) continue
      // Paling banyak dua peta per frame saat bergerak; yang jauh boleh menyusul.
      if (!sekaligus && digambar >= 1 && !k.kotor && i > 0) continue
      digambar++
      const texel = (2 * s) / k.shadow.mapSize.width
      kanan.crossVectors(Object3D.DEFAULT_UP, arahCahaya)
      if (kanan.lengthSq() < 1e-6) kanan.set(1, 0, 0)
      kanan.normalize()
      atas.crossVectors(arahCahaya, kanan)
      // Membulatkan ke texel supaya tepi bayangan tidak merayap.
      const u = Math.round(tuju.dot(kanan) / texel) * texel
      const v = Math.round(tuju.dot(atas) / texel) * texel
      const w = tuju.dot(arahCahaya)
      k.pusat.value.set(0, 0, 0).addScaledVector(kanan, u).addScaledVector(atas, v).addScaledVector(arahCahaya, w)
      k.target.position.copy(k.pusat.value)
      k.position.copy(k.pusat.value).addScaledVector(arahCahaya, this.#mundur(s))
      matriks.lookAt(k.position, k.target.position, atas)
      k.shadow.camera.up.copy(atas)
      k.arah.copy(arahCahaya)
      k.updateMatrixWorld(true)
      k.target.updateMatrixWorld(true)
      k.shadow.needsUpdate = true
      k.kotor = false
    }
    return digambar > 0
  }

  override setup(builder: never) {
    if (this.#simpul.length === 0) {
      this.#simpul = this.#kaskade.map((k) => shadow(k as unknown as DirectionalLight, k.shadow))
    }
    return Fn(() => {
      this.setupShadowPosition(builder)
      const hasil = vec3(1).toVar('bayangan')
      const n = this.#kaskade.length
      // Dari yang terluas ke yang terdekat; yang lebih tajam menimpa dengan peralihan halus.
      for (let i = n - 1; i >= 0; i--) {
        const k = this.#kaskade[i]!
        const jauh = length(positionWorld.sub(k.pusat)).div(k.setengah)
        const bobot = smoothstep(0.97, 0.8, jauh)
        If(bobot.greaterThan(0), () => {
          hasil.assign(mix(hasil, vec3(float(this.#simpul[i] as never)), bobot))
        })
      }
      return hasil
    })() as never
  }

  override dispose() {
    for (const [i, k] of this.#kaskade.entries()) {
      ;(this.#simpul[i] as unknown as { dispose(): void } | undefined)?.dispose()
      k.shadow.dispose()
      k.removeFromParent()
      k.target.removeFromParent()
    }
    super.dispose()
    void this.#lampu
  }
}
