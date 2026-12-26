import { Color, DirectionalLight, HemisphereLight, type Object3D, PCFShadowMap, type Scene, Vector3 } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { posisiBulan, posisiMatahari, type PosisiLangit, terangBulan } from '@makkah/geo'
import { uniform } from 'three/tsl'
import type { Kualitas } from '../kualitas.ts'
import { KaskadeBayangan } from './bayangan.ts'
import { Langit } from './langit.ts'

/** Radiansi matahari di luar atmosfer dalam satuan adegan. */
const KUAT = 10
const BULAN = 0.022
export const DEBU_BAWAAN = 0.2

const jepit = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const mulus = (a: number, b: number, x: number) => {
  const t = jepit((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export function arahDari({ tinggi, azimut }: PosisiLangit, hasil: Vector3): Vector3 {
  const [t, a] = [(tinggi * Math.PI) / 180, (azimut * Math.PI) / 180]
  return hasil.set(Math.sin(a) * Math.cos(t), Math.sin(t), -Math.cos(a) * Math.cos(t))
}

/** Luminansi relatif Rec. 709. */
const terangWarna = (w: readonly number[]) => 0.2126 * w[0]! + 0.7152 * w[1]! + 0.0722 * w[2]!

/** Matahari, bulan, langit, dan eksposur untuk satu waktu di Makkah. */
export class Pencahayaan {
  readonly langit = new Langit(DEBU_BAWAAN)
  /** 0 siang, 1 malam. Dipakai jendela, lampu masjid, dan muka jam. */
  readonly lampu = uniform(0)
  /** Radiansi yang dipantulkan lantai marmer di sekitar Ka'bah ke bidang tegak. */
  readonly pantulLantai = uniform(new Vector3())
  readonly #matahari = new DirectionalLight()
  readonly #sekitar = new HemisphereLight()
  #bayangan!: KaskadeBayangan
  readonly #induk: Object3D
  readonly #scene: Scene
  readonly #arah = new Vector3()
  readonly #arahBulan = new Vector3()
  /** Arah cahaya utama: matahari di siang hari, bulan di malam hari. */
  readonly arahUtama = new Vector3(0, 1, 0)
  eksposur = 1
  tinggiMatahari = 90

  constructor(scene: Scene, induk: Object3D, renderer: WebGPURenderer, kualitas: Kualitas) {
    this.#scene = scene
    this.#induk = induk
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    this.#matahari.castShadow = true
    induk.add(this.#matahari, this.#matahari.target, this.#sekitar)
    this.setKualitas(kualitas)
    scene.backgroundNode = this.langit.latar()
    scene.fogNode = this.langit.kabut()
  }

  setKualitas(k: Kualitas) {
    this.#bayangan?.dispose()
    this.#bayangan = new KaskadeBayangan(this.#matahari, k.kaskade, k.petaBayangan)
    ;(this.#matahari.shadow as unknown as { shadowNode: KaskadeBayangan }).shadowNode = this.#bayangan
    this.#bayangan.pasang(this.#induk)
  }

  tandaiBayanganKotor() {
    this.#bayangan.tandaiKotor()
  }

  tandaiBayanganUsang() {
    this.#bayangan.tandaiUsang()
  }

  setWaktu(waktu: Date) {
    const m = posisiMatahari(waktu)
    this.tinggiMatahari = m.tinggi
    arahDari(m, this.#arah)
    arahDari(posisiBulan(waktu), this.#arahBulan)
    const bagian = terangBulan(waktu)
    const { langit, langsung } = this.langit.perbarui(this.#arah, this.#arahBulan, bagian)

    const malam = 1 - mulus(-14, -3, m.tinggi)
    this.langit.malam.value = malam
    // Lampu kota menyala sejak sekitar magrib dan padam setelah terbit.
    this.lampu.value = 1 - mulus(-3.5, 2.5, m.tinggi)

    // Di bawah cakrawala matahari tidak lagi menyinari tanah; bulan mengambil alih dengan halus.
    const siang = mulus(-1.2, 0.8, m.tinggi)
    const bulan = (1 - mulus(-7, -4, m.tinggi)) * mulus(0, 8, this.#arahBulan.y * 57.3) * bagian
    const pakaiBulan = siang === 0 && bulan > 0
    this.arahUtama.copy(pakaiBulan ? this.#arahBulan : this.#arah)
    if (this.arahUtama.y < 0.02) this.arahUtama.setY(0.02).normalize()
    if (pakaiBulan) {
      this.#matahari.color.setRGB(0.75, 0.85, 1)
      this.#matahari.intensity = BULAN * bulan * KUAT
    } else {
      const [r, g, b] = langsung
      const terkuat = Math.max(r, g, b, 1e-6)
      this.#matahari.color.setRGB(r / terkuat, g / terkuat, b / terkuat)
      this.#matahari.intensity = KUAT * terkuat * siang
    }

    const [lr, lg, lb] = langit.map((v) => v * KUAT) as [number, number, number]
    const dasar = 0.02 * malam
    const [ar, ag, ab] = [lr + dasar * 0.75, lg + dasar * 0.85, lb + dasar * 1.25]
    // HemisphereLight dibagi pi di BRDF, sama seperti irradiansi biasa.
    this.#sekitar.color.setRGB(ar, ag, ab)
    this.#sekitar.intensity = 1
    // Pantulan dari tanah berwarna pasir, ikut diterangi matahari.
    const pantul = 0.3 * (Math.max(0, this.#arah.y) * KUAT * siang * 0.55)
    this.#sekitar.groundColor.setRGB(
      0.42 * (pantul * langsung[0] + ar * 0.5),
      0.36 * (pantul * langsung[1] + ag * 0.5),
      0.29 * (pantul * langsung[2] + ab * 0.5),
    )

    // Dibagi pi karena dikalikan albedo langsung di emissive, tanpa lewat BRDF.
    const lantai = (Math.max(0, this.#arah.y) * KUAT * siang * 0.72) / Math.PI
    this.pantulLantai.value.set(lantai * langsung[0] * 0.8, lantai * langsung[1] * 0.78, lantai * langsung[2] * 0.75).multiplyScalar(0.75)

    this.eksposur = this.#hitungEksposur(langit, langsung, siang)
  }

  /** Eksposur dari cahaya yang jatuh, bukan dari isi layar, jadi tidak berdenyut saat menoleh. */
  #hitungEksposur(langit: readonly number[], langsung: readonly number[], siang: number): number {
    const datar = terangWarna(langit) + terangWarna(langsung) * Math.max(0.12, this.#arah.y) * siang
    const terang = datar * KUAT + 0.55 * this.lampu.value + 0.004
    // Mata menyesuaikan diri, tetapi tidak sepenuhnya: senja tetap terasa lebih gelap dari siang.
    return jepit(1.85 / terang ** 0.88, 0.2, 3.4)
  }

  /** Mengembalikan true bila peta bayangan perlu digambar di frame ini. */
  perbaruiBayangan(kamera: Vector3, pandang: Vector3, tinggi: number, sekaligus: boolean): boolean {
    this.#matahari.target.position.copy(kamera)
    this.#matahari.position.copy(kamera).addScaledVector(this.arahUtama, 1000)
    return this.#bayangan.perbarui(kamera, pandang, this.arahUtama, tinggi, sekaligus)
  }

  get warnaMatahari() {
    return new Color().copy(this.#matahari.color)
  }

  dispose() {
    this.#bayangan.dispose()
    this.#matahari.dispose()
    this.#sekitar.dispose()
    this.langit.dispose()
    this.#scene.backgroundNode = null
    this.#scene.fogNode = null
  }
}
