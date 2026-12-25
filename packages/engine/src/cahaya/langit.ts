import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat, Vector3 } from 'three'
import {
  acos,
  asin,
  clamp,
  cross,
  dot,
  exp,
  Fn,
  float,
  floor,
  fog,
  fract,
  length,
  max,
  mix,
  normalize,
  positionWorld,
  positionWorldDirection,
  cameraPosition,
  sign,
  smoothstep,
  sqrt,
  step,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import type { Node } from 'three/webgpu'
import { Atmosfer, LEBAR, TINGGI, type Warna } from './atmosfer.ts'

type SimpulVec3 = Node<'vec3'>

const JARI_MATAHARI = 0.00465
const JARI_BULAN = 0.00452

/** Langit, kabut, bintang, dan bulan. Semuanya membaca peta langit yang sama. */
export class Langit {
  readonly #data = new Float32Array(LEBAR * TINGGI * 4)
  readonly #isi = new Uint16Array(LEBAR * TINGGI * 4)
  readonly peta: DataTexture
  #atmosfer: Atmosfer

  readonly arahMatahari = uniform(new Vector3(0, 1, 0))
  readonly arahBulan = uniform(new Vector3(0, -1, 0))
  /** Radiansi matahari di luar atmosfer, sudah termasuk satuan adegan. */
  readonly kuat = uniform(10)
  readonly warnaMatahari = uniform(new Vector3(1, 1, 1))
  /** 0 siang, 1 malam penuh. */
  readonly malam = uniform(0)
  /** Cahaya kota yang memantul di debu, terutama dekat cakrawala. */
  readonly pendarKota = uniform(new Vector3(0.012, 0.0095, 0.007))
  readonly jarakPandang = uniform(1)
  readonly #bulanTerang = uniform(1)

  constructor(debu: number) {
    this.#atmosfer = new Atmosfer(debu)
    this.peta = new DataTexture(this.#isi, LEBAR, TINGGI, RGBAFormat, HalfFloatType)
    this.peta.minFilter = this.peta.magFilter = LinearFilter
    this.setDebu(debu)
  }

  setDebu(debu: number) {
    if (debu !== this.#atmosfer.debu) this.#atmosfer = new Atmosfer(debu)
    // Jarak pandang 60 km saat bersih sampai 8 km saat berdebu.
    this.jarakPandang.value = 60_000 * (8 / 60) ** debu
  }

  /** Menghitung ulang peta. Mengembalikan irradiansi langit dan sisa cahaya matahari di permukaan. */
  perbarui(matahari: Vector3, bulan: Vector3, bulanTerang: number): { langit: Warna; langsung: Warna } {
    const tinggi = Math.asin(matahari.y)
    this.#atmosfer.isiPeta(tinggi, this.#data)
    for (let i = 0; i < this.#data.length; i++) this.#isi[i] = DataUtils.toHalfFloat(this.#data[i]!)
    this.peta.needsUpdate = true
    this.arahMatahari.value.copy(matahari)
    this.arahBulan.value.copy(bulan)
    this.#bulanTerang.value = bulanTerang
    const langsung = this.#atmosfer.tembus(300, matahari.y, [0, 0, 0])
    this.warnaMatahari.value.set(...langsung)
    return { langit: Atmosfer.irradiansi(this.#data), langsung }
  }

  /** Radiansi langit tanpa piringan matahari dan bintang. Dipakai kabut dan pantulan. */
  readonly radiansi = Fn(([arah]: [SimpulVec3]) => {
    const d = normalize(arah)
    const datar = normalize(vec2(d.x, d.z).add(vec2(1e-5, 0)))
    const matahariDatar = normalize(vec2(this.arahMatahari.x, this.arahMatahari.z).add(vec2(1e-5, 0)))
    const u = acos(clamp(dot(datar, matahariDatar), -1, 1)).div(Math.PI)
    const el = asin(clamp(d.y, -1, 1)).div(Math.PI / 2)
    const v = sign(el).mul(sqrt(el.abs())).mul(0.5).add(0.5)
    // Pusat texel, supaya tepi peta tidak tercampur.
    const uv = vec2(u, v).mul(vec2(LEBAR - 1, TINGGI - 1)).add(0.5).div(vec2(LEBAR, TINGGI))
    const siang = texture(this.peta, uv).rgb.mul(this.kuat)
    const dekatCakrawala = exp(max(d.y, 0).mul(-5))
    const malam = vec3(0.0012, 0.0017, 0.0032).add(this.pendarKota.mul(dekatCakrawala)).mul(this.malam)
    return siang.add(malam)
  })

  /** Latar penuh: langit, matahari, bulan, dan bintang. */
  latar() {
    return Fn(() => {
      const d = normalize(positionWorldDirection).toVar()
      const warna = this.radiansi(d).toVar()
      const diAtas = smoothstep(-0.002, 0.004, d.y)

      const sudutMatahari = acos(clamp(dot(d, this.arahMatahari), -1, 1))
      const piringan = smoothstep(JARI_MATAHARI * 1.06, JARI_MATAHARI * 0.94, sudutMatahari)
      warna.addAssign(this.warnaMatahari.mul(this.kuat).mul(piringan).mul(60).mul(diAtas))

      // Bulan: bola kecil yang diterangi matahari, jadi fasenya benar dengan sendirinya.
      const b = normalize(this.arahBulan)
      const kanan = normalize(cross(vec3(0, 1, 0), b))
      const atas = cross(b, kanan)
      const p = vec2(dot(d, kanan), dot(d, atas)).div(JARI_BULAN)
      const r2 = dot(p, p)
      const z = sqrt(max(float(1).sub(r2), 0))
      const normal = kanan.mul(p.x).add(atas.mul(p.y)).sub(b.mul(z))
      const sinar = smoothstep(-0.02, 0.12, dot(normal, this.arahMatahari))
      const diBulan = smoothstep(1.05, 0.9, r2).mul(step(0, dot(d, b)))
      const bercak = fract(sin3(normal.mul(3))).mul(0.25).add(0.75)
      warna.addAssign(
        vec3(1, 0.96, 0.88).mul(sinar).mul(bercak).mul(diBulan).mul(mix(0.35, 0.55, this.malam)).mul(diAtas),
      )

      // Bintang redup: langit Makkah terang oleh lampu kota.
      const kisi = d.mul(170)
      const sel = floor(kisi)
      const acak = fract(sinHash(sel))
      const pusat = fract(kisi).sub(0.5)
      const titik = smoothstep(0.16, 0.02, length(pusat)).mul(step(0.9965, acak))
      const redup = smoothstep(0.05, 0.6, d.y).mul(this.malam).mul(float(1).sub(diBulan))
      warna.addAssign(vec3(0.8, 0.86, 1).mul(titik).mul(fract(acak.mul(913.7)).mul(0.05).add(0.01)).mul(redup))
      return warna
    })()
  }

  /** Kabut jarak: benda jauh melebur ke warna cakrawala di arah pandangnya. */
  kabut() {
    const ke = positionWorld.sub(cameraPosition)
    const jarak = length(ke)
    const arah = normalize(ke)
    // Di dekat cakrawala saja, supaya tanah di bawah kamera udara tidak ikut membiru.
    const warna = this.radiansi(normalize(vec3(arah.x, max(arah.y, 0.015), arah.z)))
    const faktor = float(1).sub(exp(jarak.div(this.jarakPandang).mul(-1.9)))
    return fog(warna, faktor.mul(0.985))
  }

  dispose() {
    this.peta.dispose()
  }
}

const sin3 = Fn(([p]: [SimpulVec3]) => dot(p, vec3(1.7, 9.2, 5.3)).sin().mul(0.5).add(0.5))
const sinHash = Fn(([p]: [SimpulVec3]) => dot(p, vec3(127.1, 311.7, 74.7)).sin().mul(43_758.5453))
