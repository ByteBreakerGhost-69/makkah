import { type Texture, Vector3 } from 'three'
import {
  abs,
  atan,
  cameraPosition,
  clamp,
  cos,
  dot,
  exp,
  float,
  floor,
  Fn,
  fract,
  length,
  max,
  min,
  mix,
  mod,
  normalize,
  normalFlat,
  normalView,
  normalWorld,
  normalWorldGeometry,
  positionWorld,
  reflect,
  select,
  sin,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl'
import { MeshStandardNodeMaterial, type Node } from 'three/webgpu'
import type { Langit } from '../cahaya/langit.ts'
import { acak2 } from './bahan-kota.ts'
import type { SeragamDunia } from './bahan-tanah.ts'
import { garis, garisUlang, isi, kotakBulat } from './pola.ts'

/** Ekspor glTF dari Blender membalik v, jadi dikembalikan supaya v naik ke atas dalam meter. */
const uvMeter = vec2(uv().x, float(1).sub(uv().y))
type RGB = [number, number, number]
const EMAS: RGB = [0.93, 0.66, 0.27]
const TAU = Math.PI * 2

/** Semua bahan landmark. Namanya sama dengan nama bahan di pipeline/kit/mesh.py. */
export class BahanLandmark {
  readonly #peta = new Map<string, MeshStandardNodeMaterial>()
  /** Jam Makkah dalam pecahan hari, untuk jarum menara jam. */
  readonly jam = uniform(0)

  constructor(s: SeragamDunia, langit: Langit, derau: Texture, lampu: Node<'float'>, pantulLantai: Node<'vec3'>) {
    const arahPandang = normalize(positionWorld.sub(cameraPosition))
    const pantul = reflect(arahPandang, normalWorld)
    /** Pantulan langit; di bawah cakrawala diganti warna tanah yang ikut terang. */
    const lingkungan = Fn(() => {
      const atas = langit.radiansi(vec3(pantul.x, max(pantul.y, 0.02), pantul.z))
      const tanah = vec3(0.32, 0.27, 0.21).mul(atas.g.mul(0.9))
      const marmerMalam = vec3(0.5, 0.48, 0.44).mul(lampu).mul(0.5)
      return mix(tanah, atas, smoothstep(-0.25, 0.12, pantul.y)).add(marmerMalam)
    })
    const fresnel = (f0: number) => float(f0).add(float(1 - f0).mul(float(1).sub(clamp(dot(arahPandang.negate(), normalWorld), 0, 1)).pow(5)))

    /**
     * Lampu sorot masjid di malam hari. Pelataran dan dinding diterangi merata dari tiang tinggi,
     * lebih terang di sekitar Mataf, dan meredup ke puncak menara.
     */
    const jauh = length(s.xz)
    const tegakLurus = mix(0.62, 1, clamp(normalWorldGeometry.y.mul(0.5).add(0.5), 0, 1))
    const sorotHaram = mix(0.34, 1, exp(jauh.div(-150)))
      .mul(mix(1, 0.45, smoothstep(15, 130, positionWorld.y)))
      // Atap tidak disorot; yang sampai ke sana hanya pantulan.
      .mul(mix(1, 0.3, smoothstep(5, 14, positionWorld.y).mul(smoothstep(0.5, 0.95, normalWorldGeometry.y))))
      .mul(smoothstep(900, 420, jauh))
    // Lantai menerima cahaya dari atas; diredupkan supaya marmernya masih punya urat dan nat.
    const sorotLantai = mix(1, 0.5, smoothstep(0.7, 0.98, normalWorldGeometry.y))
    // Landmark manasik jauh dari Haram dan punya tiang lampunya sendiri, lebih redup.
    const sorot = max(sorotHaram.mul(sorotLantai), smoothstep(2500, 3200, jauh).mul(0.3)).mul(tegakLurus).mul(lampu).mul(0.36)
    // Siang hari lantai marmer memantulkan matahari ke dinding, langit-langit, dan sisi yang teduh.
    const balik = clamp(float(0.62).sub(normalWorldGeometry.y.mul(0.5)), 0, 1).mul(smoothstep(520, 140, jauh)).mul(smoothstep(70, 4, positionWorld.y))
    const terangi = (albedo: Node<'vec3'>) => albedo.mul(vec3(1, 0.965, 0.9).mul(sorot).add(pantulLantai.mul(balik)))

    const buat = (nama: string, albedo: Node<'vec3'>, kasar: number | Node<'float'>, opsi: { logam?: number; pijar?: Node<'vec3'> } = {}) => {
      const m = new MeshStandardNodeMaterial({ metalness: opsi.logam ?? 0 })
      m.name = nama
      m.colorNode = albedo
      m.roughnessNode = typeof kasar === 'number' ? float(kasar) : kasar
      m.emissiveNode = opsi.pijar ? terangi(albedo).add(opsi.pijar) : terangi(albedo)
      this.#peta.set(nama, m)
      return m
    }

    const p3 = vec3(s.xz.x.mod(512), positionWorld.y, s.xz.y.mod(512))
    /** Derau di bidang yang paling menghadap permukaan, supaya tidak tertarik di dinding. */
    const derauBidang = (skala: number) =>
      Fn(() => {
        const n = abs(normalWorldGeometry)
        const datar = select(n.y.greaterThan(0.6), p3.xz, select(n.x.greaterThan(n.z), p3.zy, p3.xy))
        return texture(derau, datar.div(skala))
      })()
    const urat = derauBidang(9)
    const bercak = derauBidang(41)

    /*
     * Semua batu memakai shader yang sama persis; yang berbeda hanya nilai seragamnya. GPU cukup
     * mengompilasi satu pipeline untuk sembilan bahan, dan itu memangkas beberapa detik waktu muat.
     */
    const lajur = step(0.5, fract(positionWorld.y.div(0.92 * 2)))
    const nat = garisUlang(positionWorld.y, float(0.92), float(0.02))
    const batu = (nama: string, a: RGB, b: RGB, { kasar = 0.8, urat: u = 0.1, noda = 0.05, berlajur = 0 } = {}) => {
      const [wa, wb] = [uniform(new Vector3(...a)), uniform(new Vector3(...b))]
      const [ku, kn, kl, kk] = [uniform(u), uniform(noda), uniform(berlajur), uniform(kasar)]
      const warna = mix(wa, wb, lajur.mul(kl))
        .mul(urat.r.sub(0.55).mul(ku).mul(2).add(1))
        .mul(bercak.r.sub(0.55).mul(kn).mul(2).add(1))
        .mul(float(1).sub(nat.mul(kl).mul(0.2)))
      buat(nama, warna, kk)
    }
    batu('marmer', [0.785, 0.77, 0.74], [0.785, 0.77, 0.74], { kasar: 0.42, urat: 0.08 })
    // Dinding luar masjid: lajur batu abu muda dan krem berselang-seling, dengan nat tipis.
    batu('marmer-abu', [0.6, 0.575, 0.535], [0.545, 0.53, 0.505], { kasar: 0.55, urat: 0.1, berlajur: 1 })
    batu('batu-krem', [0.64, 0.548, 0.427], [0.64, 0.548, 0.427], { kasar: 0.78, urat: 0.13 })
    batu('batu-tua', [0.355, 0.287, 0.222], [0.355, 0.287, 0.222], { urat: 0.13 })
    batu('plester', [0.755, 0.73, 0.685], [0.755, 0.73, 0.685], { kasar: 0.85, urat: 0.05, noda: 0.07 })
    batu('gelap', [0.028, 0.026, 0.024], [0.028, 0.026, 0.024], { kasar: 0.95 })
    batu('batu-hitam', [0.016, 0.0155, 0.0155], [0.016, 0.0155, 0.0155])
    batu('beton', [0.66, 0.635, 0.595], [0.66, 0.635, 0.595], { kasar: 0.85, urat: 0.07, noda: 0.1 })
    batu('kain', [0.83, 0.82, 0.8], [0.83, 0.82, 0.8], { kasar: 0.9, urat: 0.03, noda: 0.03 })
    batu('lantai-beton', [0.47, 0.45, 0.42], [0.47, 0.45, 0.42], { kasar: 0.88, urat: 0.1, noda: 0.16 })
    batu('karpet', [0.26, 0.034, 0.039], [0.26, 0.034, 0.039], { kasar: 1 })

    // Logam, kaca, dan lampu juga berbagi satu shader.
    const pijarLampu = mix(0.5, 2.6, lampu)
    const pantulan = lingkungan()
    const fresnelKaca = fresnel(0.09)
    const kilap = (nama: string, w: RGB, { kasar = 0.3, logam = 0, pantul: kp = 0, kaca = 0, pijar = [0, 0, 0] as RGB, malam = 0 } = {}) => {
      const [ww, wp] = [uniform(new Vector3(...w)), uniform(new Vector3(...pijar))]
      const [kr, kl, kpu, kk, km] = [uniform(kasar), uniform(logam), uniform(kp), uniform(kaca), uniform(malam)]
      const m = buat(nama, ww, kr, {
        pijar: pantulan.mul(mix(ww.mul(kpu), vec3(fresnelKaca), kk)).add(wp.mul(pijarLampu)).add(vec3(0.9, 0.95, 0.85).mul(lampu).mul(km)),
      })
      m.metalnessNode = kl
    }
    kilap('perak', [0.56, 0.555, 0.54], { kasar: 0.38, logam: 0.85, pantul: 0.4 })
    kilap('batu-hajar', [0.024, 0.016, 0.013], { kasar: 0.22 })
    kilap('emas', EMAS, { kasar: 0.24, logam: 1, pantul: 0.72 })
    kilap('kaca', [0.02, 0.035, 0.036], { kasar: 0.12, kaca: 1, malam: 0.12 })
    kilap('lampu', [0.9, 0.85, 0.75], { kasar: 0.6, pijar: [1, 0.86, 0.62] })
    kilap('lampu-hijau', [0.3, 0.8, 0.45], { kasar: 0.6, pijar: [0.12, 1, 0.38] })

    // Bongkah granit: muka yang patah-patah, celah gelap, dan lapisan cokelat tua di sisi tegaknya.
    const datar = smoothstep(0.3, 0.92, normalWorldGeometry.y)
    const menonjol = smoothstep(0.15, 0.6, uv().x)
    const serat = derauBidang(5.3)
    const noda = smoothstep(0.35, 0.75, bercak.r)
    const granit = mix(vec3(0.15, 0.11, 0.08), vec3(0.31, 0.24, 0.175), datar)
      .mul(mix(0.25, 1.1, menonjol))
      .mul(mix(1.12, 0.66, noda))
      .mul(mix(0.86, 1.14, serat.r))
    const batuan = buat('lantai-granit', granit, 0.94)
    const pecah = vec3(serat.g.sub(0.5), serat.b.sub(0.5), urat.g.sub(0.5)).mul(0.95)
    batuan.normalNode = normalize(normalFlat.mul(0.35).add(normalView.mul(0.65)).add(pecah.mul(smoothstep(220, 12, length(positionWorld.sub(cameraPosition))))))

    this.#kerawang(buat, lampu)
    this.#pintu(buat, lingkungan)
    this.#kiswah(buat, lingkungan)
    this.#lantai(buat, s, langit, derau, fresnel)
    this.#hotel(buat, derau, lampu)
    this.#mukaJam(buat, lampu)
  }

  /** Kerawang jendela: kisi bintang segi delapan dari kayu gelap, menyala hangat dari dalam di malam hari. */
  #kerawang(buat: Pembuat, lampu: Node<'float'>) {
    const m = uvMeter
    const sel = fract(m.div(0.62)).sub(0.5).mul(0.62)
    const kotakA = abs(max(abs(sel.x), abs(sel.y)).sub(0.17))
    const kotakB = abs(abs(sel.x).add(abs(sel.y)).mul(Math.SQRT1_2).sub(0.17))
    const kisi = max(garis(min(kotakA, kotakB), float(0.05)), garis(min(abs(sel.x).sub(0.31), abs(sel.y).sub(0.31)).abs(), float(0.045)))
    const rangka = max(garisUlang(m.x, float(1.55), float(0.12)), garisUlang(m.y, float(2.3), float(0.14)))
    const kayu = max(kisi, rangka)
    const warna = mix(vec3(0.022, 0.02, 0.018), vec3(0.16, 0.115, 0.075), kayu)
    buat('perunggu', warna, 0.6, { pijar: vec3(1, 0.66, 0.34).mul(float(1).sub(kayu)).mul(lampu).mul(0.42) })
  }

  /** Daun pintu emas: tiga panel berbingkai dengan medali bintang, tanpa huruf. */
  #pintu(buat: Pembuat, lingkungan: () => Node<'vec3'>) {
    const { x: u, y: v } = uvMeter
    const [t0, t1] = [3.1 * 0.36, 3.1 * 0.7]
    const batas = select(v.lessThan(t0), vec2(0.06, t0 - 0.03), select(v.lessThan(t1), vec2(t0 + 0.03, t1 - 0.03), vec2(t1 + 0.03, 3.04)))
    const p = vec2(u, v.sub(batas.x.add(batas.y).mul(0.5)))
    const setengah = vec2(float(0.36), batas.y.sub(batas.x).mul(0.5))
    const tepi = kotakBulat(p, setengah, float(0.03))
    const r = length(p)
    const bintang = r.sub(cos(atan(p.y, p.x).mul(8)).mul(0.035).add(0.19))
    const kisi = max(garisUlang(p.x.add(p.y), float(0.085), float(0.012)), garisUlang(p.x.sub(p.y), float(0.085), float(0.012)))
    const relung = max(
      max(garis(tepi, float(0.022)), garis(tepi.add(0.05), float(0.01))),
      max(max(garis(bintang, float(0.014)), garis(r.sub(0.1), float(0.01))), kisi.mul(isi(tepi.add(0.06))).mul(float(1).sub(isi(bintang.sub(0.02)))).mul(0.6)),
    )
    const warna = vec3(0.9, 0.63, 0.25).mul(mix(1, 0.42, relung))
    const m = buat('pintu', warna, mix(0.3, 0.6, relung), { pijar: lingkungan().mul(warna).mul(0.7) })
    m.metalnessNode = float(1)
  }

  /**
   * Kain Kiswah. u = 100 x nomor sisi + meter dari tengah sisi, v = tinggi dalam meter.
   * Hizam dan sitarah memakai sulur emas tanpa huruf: teks ayat menunggu sumber dan peninjau (PRD-06).
   */
  #kiswah(buat: Pembuat, lingkungan: () => Node<'vec3'>) {
    const { x: u0, y: v } = uvMeter
    const sisi = floor(u0.div(100).add(0.5))
    const u = u0.sub(sisi.mul(100))
    const diSitarah = step(4.5, sisi)

    // Tenunan: pita zig-zag selebar 34 cm yang hanya beda kilap, dan benang halus dari dekat.
    const zig = abs(fract(u.div(0.42)).sub(0.5)).mul(0.42)
    const pita = smoothstep(0.42, 0.5, fract(v.add(zig).div(0.34)).sub(0.5).abs())
    const benang = sin(u.mul(1400)).mul(sin(v.mul(1400)))
    const dekat = smoothstep(9, 1.2, length(positionWorld.sub(cameraPosition)))
    const kain = vec3(0.021, 0.0205, 0.0215)
      .mul(mix(1, 1.55, pita))
      .mul(benang.mul(0.35).mul(dekat).add(1))

    /** Sulur: dua gelombang berjalin dengan lingkaran di simpulnya. */
    const sulur = Fn(([p, panjang, tinggi, tebal]: [Node<'vec2'>, Node<'float'>, Node<'float'>, Node<'float'>]) => {
      const f = p.x.div(panjang).mul(TAU)
      const a = sin(f).mul(tinggi)
      const lereng = cos(f).mul(tinggi).mul(TAU).div(panjang)
      const koreksi = lereng.mul(lereng).add(1).sqrt()
      const g1 = garis(p.y.sub(a).div(koreksi), tebal)
      const g2 = garis(p.y.add(a).div(koreksi), tebal)
      // Bunga di tiap lengkung dan titik di tiap persilangan.
      const lk = fract(p.x.div(panjang).mul(2)).sub(0.5).mul(panjang).mul(0.5)
      const bunga = vec2(lk, abs(p.y).sub(tinggi.mul(0.02)))
      const kelopak = length(bunga).sub(tinggi.mul(0.3).mul(cos(atan(bunga.y, bunga.x).mul(8)).mul(0.22).add(1)))
      const inti = isi(length(bunga).sub(tinggi.mul(0.1)))
      const tepiBunga = garis(kelopak, tebal.mul(0.9))
      return max(max(g1, g2), max(tepiBunga, inti))
    })

    // Hizam: pita emas 0,95 m di sepertiga atas, dibagi kartus berujung runcing.
    const [h0, h1] = [8.9, 9.85]
    const diHizam = step(h0, v).mul(step(v, h1)).mul(float(1).sub(diSitarah))
    const hy = v.sub((h0 + h1) / 2)
    const kartus = 2.42
    const hx = fract(u.div(kartus).add(0.5)).sub(0.5).mul(kartus)
    const runcing = kotakBulat(vec2(abs(hx).add(abs(hy).mul(0.42)), hy), vec2(1.12, 0.32), float(0.05))
    const bintang = vec2(abs(hx).sub(kartus / 2), hy)
    const segi = min(max(abs(bintang.x), abs(bintang.y)), abs(bintang.x).add(abs(bintang.y)).mul(Math.SQRT1_2)).sub(0.085)
    const tepiHizam = max(garis(abs(hy).sub(0.44), float(0.045)), garis(abs(hy).sub(0.385), float(0.014)))
    const isiKartus = sulur(vec2(hx, hy), float(0.62), float(0.2), float(0.022)).mul(isi(runcing.add(0.05)))
    const pola = max(max(tepiHizam, garis(runcing, float(0.03))), max(isiKartus, max(isi(segi), garis(segi.sub(0.045), float(0.012)))))
    const benangHizam = pola.mul(diHizam)

    // Panel kecil di bawah hizam, tiap 2,42 m di antara kartus.
    const lentera = vec2(fract(u.div(kartus)).sub(0.5).mul(kartus), v.sub(8.05))
    const badan = kotakBulat(lentera, vec2(0.3, 0.42), float(0.28))
    const diLentera = max(garis(badan, float(0.028)), max(garis(badan.add(0.07), float(0.01)), sulur(lentera.yx, float(0.42), float(0.11), float(0.016)).mul(isi(badan.add(0.09)))))
      .mul(step(7.4, v)).mul(step(v, 8.7)).mul(float(1).sub(diSitarah))

    // Sitarah: bingkai bertumpuk, lengkung runcing, dan medali. u = 0 di tengah pintu.
    const lebar = 1.625
    const [s0, s1] = [1.9, 8.75]
    const tepi = min(float(lebar).sub(abs(u)), min(v.sub(s0), float(s1).sub(v)))
    const bingkai = max(max(garis(tepi.sub(0.05), float(0.05)), garis(tepi.sub(0.3), float(0.03))), garis(tepi.sub(0.36), float(0.01)))
    const diBingkai = step(0.075, tepi).mul(step(tepi, 0.285))
    const sepanjang = select(float(lebar).sub(abs(u)).lessThan(min(v.sub(s0), float(s1).sub(v))), v, u)
    const isiBingkai = sulur(vec2(sepanjang, tepi.sub(0.18)), float(0.34), float(0.07), float(0.014)).mul(diBingkai)
    const dalam = step(0.38, tepi)
    const baris = floor(v.sub(5.6).div(0.96))
    const panel = kotakBulat(vec2(u, fract(v.sub(5.6).div(0.96)).sub(0.5).mul(0.96)), vec2(1.17, 0.4), float(0.12))
    const isiPanel = max(garis(panel, float(0.026)), sulur(vec2(u.add(baris.mul(0.2)), fract(v.sub(5.6).div(0.96)).sub(0.5).mul(0.96)), float(0.58), float(0.22), float(0.02)).mul(isi(panel.add(0.06))))
    const benangSitarah = max(max(bingkai, isiBingkai), isiPanel.mul(dalam).mul(step(5.6, v))).mul(diSitarah)

    const emas = clamp(max(max(benangHizam, diLentera), benangSitarah), 0, 1).toVar('benangEmas')
    const kilauBenang = mix(0.72, 1.15, fract(sin(u.mul(311)).mul(sin(v.mul(173))).mul(43.7)))
    const warna = mix(kain, vec3(0.82, 0.58, 0.22).mul(mix(1, kilauBenang, dekat)), emas)
    const m = buat('kiswah', warna, mix(mix(0.82, 0.62, pita), float(0.42), emas), { pijar: lingkungan().mul(vec3(0.82, 0.58, 0.22)).mul(0.34).mul(emas) })
    m.metalnessNode = emas.mul(0.75)
    m.normalNode = Fn(() => {
      // Lipatan tegak yang lembut, makin dalam ke bawah, dan hilang di bawah hizam yang kaku.
      const kuat = smoothstep(9.2, 1, v).mul(0.075).mul(float(1).sub(diSitarah.mul(0.7)))
      const l = sin(u.mul(5.1).add(sin(v.mul(0.7)).mul(0.6))).add(sin(u.mul(11.7).add(v.mul(0.4))).mul(0.45))
      const samping = normalize(vec3(normalView.z, 0, normalView.x.negate()))
      return normalize(normalView.add(samping.mul(l).mul(kuat)))
    })()
  }

  /** Lantai marmer. Nat dihitung dari koordinat, jadi tetap tajam dan tidak berulang. */
  #lantai(buat: Pembuat, s: SeragamDunia, langit: Langit, derau: Texture, fresnel: (f: number) => Node<'float'>) {
    const pantulLantai = (kuat: Node<'float'>) => {
      const arah = normalize(positionWorld.sub(cameraPosition))
      return langit.radiansi(vec3(arah.x, max(arah.y.negate(), 0.02), arah.z)).mul(fresnel(0.035)).mul(kuat)
    }
    const halus = texture(derau, s.xz.mod(512).div(23)).r
    const urat = texture(derau, s.xz.mod(512).div(vec2(2.9, 4.1))).g

    // Mataf: ubin melingkar mengelilingi Ka'bah.
    const r = length(s.xz)
    const sudut = atan(s.xz.y, s.xz.x)
    const LEBAR = 0.62
    const cincin = floor(r.div(LEBAR))
    const banyak = max(floor(cincin.add(0.5).mul(LEBAR).mul(TAU).div(1.18)), 8)
    const geser = fract(cincin.mul(0.5))
    const petak = sudut.div(TAU).add(0.5).mul(banyak).add(geser)
    const natR = garisUlang(r, float(LEBAR), float(0.006))
    const natT = garisUlang(petak.div(banyak).mul(TAU).mul(r), TAU_R(r, banyak), float(0.005))
    const acak = acak2(vec2(cincin, floor(mod(petak, banyak))))
    // Garis saf tiap 1,24 m, abu kecokelatan.
    const saf = garisUlang(r.sub(LEBAR / 2), float(LEBAR * 2), float(0.045)).mul(smoothstep(9, 11, r))
    const putih = vec3(0.8, 0.79, 0.77)
      .mul(mix(0.93, 1.04, acak))
      .mul(mix(0.94, 1.03, halus))
      .mul(mix(0.965, 1.02, urat))
    const warna = mix(putih, vec3(0.47, 0.42, 0.36), saf.mul(0.6)).mul(mix(1, 0.72, max(natR, natT)))
    const kilap = mix(0.24, 0.36, urat)
    buat('lantai-mataf', warna, kilap, { pijar: pantulLantai(float(0.62)) })

    // Pelataran dan aula: ubin persegi searah sisi Ka'bah, dengan jalur gelap tiap dua belas ubin.
    const [c, d] = [Math.cos(0.5882), Math.sin(0.5882)]
    const q = vec2(s.xz.x.mul(c).add(s.xz.y.mul(d)), s.xz.y.mul(c).sub(s.xz.x.mul(d)))
    const natQ = max(garisUlang(q.x, float(1.2), float(0.007)), garisUlang(q.y, float(1.2), float(0.007)))
    const jalur = max(garisUlang(q.x, float(14.4), float(0.6)), garisUlang(q.y, float(14.4), float(0.6)))
    const acakQ = acak2(floor(q.div(1.2)).mod(251))
    const ubin = mix(vec3(0.735, 0.72, 0.695), vec3(0.5, 0.475, 0.44), jalur.mul(0.75))
      .mul(mix(0.93, 1.04, acakQ))
      .mul(mix(0.9, 1.04, halus))
      .mul(mix(1, 0.78, natQ))
    buat('lantai', ubin, 0.42, { pijar: pantulLantai(float(0.4)) })
  }

  /** Menara hotel: pita jendela tegak di antara pilaster batu krem. u dan v dalam meter. */
  #hotel(buat: Pembuat, derau: Texture, lampu: Node<'float'>) {
    const m = uvMeter
    const kolom = m.x.div(3.9)
    const baris = m.y.div(3.55)
    const [fu, fv] = [fract(kolom), fract(baris)]
    const w = vec2(kolom, baris).fwidth().mul(0.75)
    const lebur = smoothstep(0.35, 0.9, max(w.x, w.y))
    const mendatar = smoothstep(float(0.2).sub(w.x), float(0.2).add(w.x), fu).mul(smoothstep(float(0.8).add(w.x), float(0.8).sub(w.x), fu))
    const tegak = smoothstep(float(0.2).sub(w.y), float(0.2).add(w.y), fv).mul(smoothstep(float(0.86).add(w.y), float(0.86).sub(w.y), fv))
    const kaca = mix(mendatar.mul(tegak), float(0.4), lebur).mul(step(normalWorldGeometry.y, 0.5))
    const pita = garisUlang(m.y, float(3.55 * 8), float(1.1))
    const noda = texture(derau, m.div(vec2(37, 90))).r
    const batu = vec3(0.62, 0.53, 0.415).mul(mix(0.88, 1.07, noda)).mul(mix(1, 0.82, pita))
    const sel = vec2(floor(kolom), floor(baris))
    const a = acak2(sel.mod(283))
    const menyala = mix(step(0.66, a).mul(mix(0.35, 1, fract(a.mul(71)))), float(0.23), lebur)
    // Kusen, pembagi daun, bayangan ambang, dan langkan balkon di sepertiga bawah jendela.
    const dekat = float(1).sub(lebur)
    const kusen = smoothstep(float(0.36).add(w.x), 0.35, abs(fu.sub(0.5))).mul(smoothstep(float(0.4).add(w.y), 0.39, abs(fv.sub(0.53)))).mul(float(1).sub(kaca)).mul(dekat)
    const dindingHotel = batu.mul(mix(1, 1.2, kusen))
    const daun = smoothstep(w.x.add(0.012), 0.01, abs(fu.sub(0.5))).max(smoothstep(w.y.add(0.012), 0.01, abs(fv.sub(0.66))))
    const jeruji = smoothstep(0.3, 0.2, abs(fract(kolom.mul(12)).sub(0.5))).mul(smoothstep(0.05, 0.02, w.x)).max(smoothstep(w.y.add(0.018), 0.014, abs(fv.sub(0.43)))).mul(smoothstep(float(0.44).add(w.y), 0.44, fv))
    const kacaHotel = mix(vec3(0.085, 0.1, 0.11), vec3(0.035, 0.042, 0.048), smoothstep(0.68, 0.86, fv).mul(dekat))
    const isiJendela = mix(kacaHotel, vec3(0.36, 0.3, 0.22), daun.mul(0.8).max(jeruji.mul(0.7)).mul(dekat))
    buat('hotel', mix(dindingHotel, isiJendela, kaca), mix(0.75, 0.2, kaca.mul(float(1).sub(lebur))), {
      pijar: vec3(1, 0.74, 0.44).mul(menyala).mul(kaca).mul(lampu).mul(0.55).add(batu.mul(vec3(1, 0.85, 0.62)).mul(lampu).mul(0.055)),
    })
  }

  /** Muka jam 43 m. uv 0 sampai 1. Jarum mengikuti waktu Makkah. */
  #mukaJam(buat: Pembuat, lampu: Node<'float'>) {
    const p = uvMeter.sub(0.5).mul(2)
    const r = length(p)
    // 0 di angka dua belas, searah jarum jam.
    const sudut = atan(p.x, p.y)
    const putaran = sudut.div(TAU).add(1).fract()
    const jarum = (nilai: Node<'float'>, panjang: number, tebal: number) => {
      const t = nilai.mul(TAU)
      const arah = vec2(sin(t), cos(t))
      const maju = dot(p, arah)
      const samping = abs(p.x.mul(arah.y).sub(p.y.mul(arah.x)))
      const badan = samping.sub(mix(tebal, tebal * 0.35, clamp(maju.div(panjang), 0, 1)))
      return isi(max(badan, max(maju.sub(panjang), maju.negate().sub(0.14))))
    }
    const menit = this.jam.mul(24).fract()
    const jamPendek = this.jam.mul(2).fract()
    const jarumJam = max(jarum(jamPendek, 0.5, 0.045), jarum(menit, 0.78, 0.03))
    const poros = isi(r.sub(0.07))
    // Dua belas tanda jam tebal dan enam puluh tanda menit.
    const tanda12 = abs(fract(putaran.mul(12).add(0.5)).sub(0.5)).div(12).mul(TAU).mul(r)
    const tanda60 = abs(fract(putaran.mul(60).add(0.5)).sub(0.5)).div(60).mul(TAU).mul(r)
    const bagi4 = abs(fract(putaran.mul(4).add(0.5)).sub(0.5)).div(4).mul(TAU).mul(r)
    const diJam = isi(max(tanda12.sub(0.02), abs(r.sub(0.79)).sub(0.095)))
    const diUtama = isi(max(bagi4.sub(0.034), abs(r.sub(0.77)).sub(0.125)))
    const diMenit = isi(max(tanda60.sub(0.0055), abs(r.sub(0.865)).sub(0.025)))
    const cincin = max(garis(r.sub(0.92), float(0.02)), garis(r.sub(0.6), float(0.008)))
    // Bintang dua belas di tengah, hiasan geometris.
    const b = r.sub(cos(sudut.mul(12)).mul(0.045).add(0.36))
    const hias = garis(b, float(0.008)).mul(float(1).sub(poros))
    const tinta = max(max(diJam, diUtama), max(diMenit, max(jarumJam, poros)))
    const lingkar = isi(r.sub(0.955))
    const dasar = mix(vec3(0.045, 0.16, 0.115), vec3(0.8, 0.82, 0.77), lingkar)
    const emas = max(cincin, hias.mul(0.7)).mul(lingkar)
    const warna = mix(mix(dasar, vec3(0.75, 0.55, 0.24), emas), vec3(0.03, 0.1, 0.075), tinta.mul(lingkar))
    // Sudut persegi di luar lingkaran diisi kisi emas.
    const kisi = max(garisUlang(p.x.add(p.y), float(0.09), float(0.012)), garisUlang(p.x.sub(p.y), float(0.09), float(0.012)))
    const akhir = mix(warna, vec3(0.72, 0.52, 0.22), kisi.mul(float(1).sub(lingkar)))
    const pijar = mix(vec3(0.05, 0.5, 0.26).mul(float(1).sub(kisi.mul(0.5))), vec3(0.72, 1, 0.8), lingkar).mul(float(1).sub(tinta.mul(lingkar).mul(0.93)))
    buat('jam', akhir, 0.45, { pijar: pijar.mul(lampu).mul(1.15) })
  }

  ambil(nama: string): MeshStandardNodeMaterial {
    // Nama dari Blender bisa berakhiran .001 bila bahan yang sama dibuat dua kali.
    const b = this.#peta.get(nama.replace(/\.\d+$/, ''))
    if (!b) throw new Error(`bahan "${nama}" tidak dikenal engine`)
    return b
  }

  get semua() {
    return [...this.#peta.values()]
  }

  dispose() {
    for (const b of this.#peta.values()) b.dispose()
  }
}

type Pembuat = (nama: string, albedo: Node<'vec3'>, kasar: number | Node<'float'>, opsi?: { logam?: number; pijar?: Node<'vec3'> }) => MeshStandardNodeMaterial

/** Lebar satu ubin di jari-jari r. */
const TAU_R = (r: Node<'float'>, banyak: Node<'float'>) => r.mul(TAU).div(banyak)
