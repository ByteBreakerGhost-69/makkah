import { type DirectionalLight, type DirectionalLightShadow, Object3D, Vector3 } from 'three'
import { ShadowBaseNode } from 'three/webgpu'
import { Fn, float, If, length, mix, positionWorld, shadow, smoothstep, uniform, vec3 } from 'three/tsl'

class Kaskade extends Object3D {
  readonly target = new Object3D()
  /** Setengah lebar di ketinggian mata, dan yang sedang dipakai. */
  readonly dasar: number
  readonly setengah = uniform(1)
  readonly pusat = uniform(new Vector3())
  shadow!: DirectionalLightShadow
  /** Arah cahaya saat peta terakhir digambar. */
  readonly arah = new Vector3()
  kotor = true
  usang = false
  umur = 0

  constructor(dasar: number) {
    super()
    this.dasar = dasar
    this.castShadow = true
  }

  /** Menara jam setinggi 601 m harus tetap membayangi, jadi lampu ditaruh cukup jauh. */
  get mundur() {
    return Math.max(this.setengah.value * 2, 1600)
  }

  aturSkala(skala: number) {
    const s = this.dasar * skala
    if (s === this.setengah.value) return
    this.setengah.value = s
    const { camera, mapSize } = this.shadow
    camera.left = camera.bottom = -s
    camera.right = camera.top = s
    camera.near = 1
    camera.far = 2 * this.mundur
    camera.updateProjectionMatrix()
    // Satu texel di peta ini sekian meter; geser penerima sepanjang normal supaya tidak berbintik.
    const texel = (2 * s) / mapSize.width
    this.shadow.normalBias = texel * 1.4
    this.shadow.bias = -texel / camera.far
    this.kotor = true
  }
}

const kanan = new Vector3()
const atas = new Vector3()
const tuju = new Vector3()

/**
 * Kaskade bayangan berpusat di dekat kamera, seperti clipmap. Tiap peta hanya digambar ulang bila
 * pusatnya bergeser cukup jauh atau matahari bergerak. Dunia ini hampir seluruhnya diam, jadi
 * kebanyakan frame tidak menggambar bayangan sama sekali.
 */
export class KaskadeBayangan extends ShadowBaseNode {
  readonly #kaskade: Kaskade[]
  readonly #lampu: DirectionalLight
  #simpul: ReturnType<typeof shadow>[] = []
  #skala = 1

  constructor(lampu: DirectionalLight, setengah: readonly number[], ukuranPeta: number) {
    super(lampu)
    this.#lampu = lampu
    this.#kaskade = setengah.map((s) => {
      const k = new Kaskade(s)
      k.shadow = lampu.shadow.clone()
      k.shadow.mapSize.set(ukuranPeta, ukuranPeta)
      k.shadow.autoUpdate = false
      k.shadow.radius = 2.4
      k.aturSkala(1)
      return k
    })
  }

  pasang(induk: Object3D) {
    for (const k of this.#kaskade) induk.add(k, k.target)
  }

  /** Isi dunia berubah: petak baru tampil atau hilang. Tiap peta menyusul bergiliran. */
  tandaiUsang() {
    for (const k of this.#kaskade) k.usang = true
  }

  /** Origin berpindah atau kualitas berganti: semua peta harus digambar sebelum dipakai lagi. */
  tandaiKotor() {
    for (const k of this.#kaskade) k.kotor = true
  }

  /**
   * Dipanggil sekali per frame sebelum render, di koordinat lokal origin mengambang.
   * Mengembalikan true bila ada peta yang perlu digambar.
   */
  perbarui(kamera: Vector3, pandang: Vector3, arahCahaya: Vector3, tinggi: number, sekaligus: boolean): boolean {
    this.#aturSkala(tinggi)
    let digambar = 0
    for (const [i, k] of this.#kaskade.entries()) {
      k.aturSkala(this.#skala)
      const s = k.setengah.value
      tuju.copy(kamera).addScaledVector(pandang, s * 0.45)
      const geser = tuju.distanceTo(k.pusat.value)
      const putar = k.arah.dot(arahCahaya)
      k.umur++
      const wajib = k.kotor || geser > s * 0.4
      // Pergeseran kecil dan isi baru boleh menunggu giliran: satu peta per frame, yang jauh lebih jarang.
      const ingin = geser > s * 0.2 || putar < 0.9999995 || k.usang
      if (!wajib && !(ingin && (sekaligus || (digambar === 0 && k.umur > 4 * (i + 1))))) continue
      digambar++
      k.umur = 0
      k.usang = false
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
      k.position.copy(k.pusat.value).addScaledVector(arahCahaya, k.mundur)
      k.shadow.camera.up.copy(atas)
      k.arah.copy(arahCahaya)
      k.updateMatrixWorld(true)
      k.target.updateMatrixWorld(true)
      k.shadow.needsUpdate = true
      k.kotor = false
    }
    return digambar > 0 || this.#kaskade.some((k) => k.usang)
  }

  /** Melebar bertahap tiga kali lipat, dengan jeda supaya tidak bolak-balik di sekitar ambang. */
  #aturSkala(tinggi: number) {
    while (tinggi > 28 * this.#skala && this.#skala < 27) this.#skala *= 3
    while (tinggi < 6.5 * this.#skala && this.#skala > 1) this.#skala /= 3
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
