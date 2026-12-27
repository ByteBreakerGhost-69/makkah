import type { Texture } from 'three'
import {
  abs,
  attribute,
  float,
  floor,
  Fn,
  fract,
  fwidth,
  max,
  mix,
  mod,
  normalFlat,
  normalize,
  normalView,
  normalWorldGeometry,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
  dot,
} from 'three/tsl'
import { MeshStandardNodeMaterial, type Node } from 'three/webgpu'
import { type SeragamDunia, uvKota } from './bahan-tanah.ts'

/** Sama dengan FASAD_MAKS_M di pipeline/buildings/extrude.py. */
const FASAD = 256
const LANTAI = 3.2
const PARAPET = 0.9

export const acak2 = Fn(([p]: [Node<'vec2'>]) => fract(dot(mod(p, 289), vec2(12.9898, 78.233)).sin().mul(43_758.5453)))
/** Kebalikan sRGB yang cukup teliti untuk warna albedo. */
export const linearkan = Fn(([c]: [Node<'vec3'>]) => c.mul(c.mul(c.mul(0.305_306_011).add(0.682_171_111)).add(0.012_522_878)))

/** Kotak lunak: 1 di antara a dan b, tepinya selebar satu piksel. */
const kotak = Fn(([x, a, b, w]: [Node<'float'>, Node<'float'>, Node<'float'>, Node<'float'>]) =>
  smoothstep(a.sub(w), a.add(w), x).mul(smoothstep(b.add(w), b.sub(w), x)),
)

const garisTengah = (x: Node<'float'>, w: Node<'float'>) => smoothstep(w.add(0.04), 0.03, abs(x))

/**
 * Satu bahan untuk seluruh kota. Jendela dihitung dari koordinat fasad dalam meter, jadi tiap gedung
 * punya irama jendela sendiri tanpa tekstur. Di kejauhan polanya melebur ke warna rata-rata.
 */
export function buatBahanKota(s: SeragamDunia, lampuKota: Texture | null, derau: Texture, lampu: Node<'float'>) {
  const bahan = new MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 })
  bahan.name = 'kota'
  const warna = attribute<'vec4'>('color', 'vec4')
  const benih = warna.a
  const dinding = step(normalWorldGeometry.y, 0.5)
  const m = uv().mul(FASAD)
  const polos = step(0.998, benih)

  const lebar = mix(2.7, 4.4, fract(benih.mul(37.7)))
  const gaya = fract(benih.mul(91.3))
  const kolom = m.x.div(lebar)
  const baris = m.y.sub(PARAPET).div(LANTAI)
  const [fu, fv] = [fract(kolom), fract(baris)]
  const [wu, wv] = [fwidth(kolom).mul(0.75), fwidth(baris).mul(0.75)]
  const setengah = mix(0.17, 0.34, fract(benih.mul(17.1)))
  const [v0, v1] = [mix(0.2, 0.3, gaya), mix(0.62, 0.78, gaya)]
  const jendela = kotak(fu, float(0.5).sub(setengah), float(0.5).add(setengah), wu)
    .mul(kotak(fv, v0, v1, wv))
    .mul(step(0, baris))
  const rataRata = setengah.mul(2).mul(v1.sub(v0))
  const jauh = smoothstep(0.35, 0.9, wu.max(wv))
  const kaca = mix(jendela, rataRata, jauh).mul(dinding).mul(float(1).sub(polos)).toVar('kaca')

  bahan.colorNode = Fn(() => {
    const dasar = linearkan(warna.rgb).toVar()
    const noda = texture(derau, vec2(m.x.div(19).add(benih.mul(7)), m.y.div(47))).r
    const pudar = mix(1, mix(0.84, 1.1, noda), dinding)
    // Garis plat lantai tipis di sebagian gedung.
    const plat = kotak(fv, float(0.93), float(1.0), wv).mul(step(0.55, gaya)).mul(float(1).sub(jauh)).mul(dinding)
    dasar.mulAssign(pudar.mul(mix(1, 0.86, plat.mul(float(1).sub(polos)))))
    // Atap sedikit digelapkan dan diberi noda supaya tidak seperti kertas.
    const atap = float(1).sub(dinding)
    const nodaAtap = texture(derau, s.xz.mod(1024).div(23)).g
    dasar.mulAssign(mix(1, mix(0.78, 1.06, nodaAtap), atap))
    // Dinding kain tenda: jahitan tegak tiap 2 m dan lipatan kecil di antaranya.
    const x = m.x.div(2)
    const jahit = smoothstep(fwidth(x).add(0.02), 0, fract(x).sub(0.5).abs().sub(0.485).abs())
    const lipat = fract(m.x.mul(1.7)).sub(0.5).abs().mul(smoothstep(0.5, 0.1, fwidth(m.x)))
    dasar.mulAssign(mix(1, float(1).sub(jahit.mul(0.28)).sub(lipat.mul(0.14)), polos.mul(dinding)))
    // Kusen terang, ambang yang menjatuhkan bayangan, dan kotak pendingin udara di bawah sebagian jendela.
    const dekat = float(1).sub(jauh).mul(dinding).mul(float(1).sub(polos)).mul(step(0, baris))
    const px = abs(fu.sub(0.5)).sub(setengah).mul(lebar)
    const [ta, tb] = [v0.sub(fv).mul(LANTAI), fv.sub(v1).mul(LANTAI)]
    const keTepi = max(px, max(ta, tb))
    const [wx, wy] = [fwidth(m.x).mul(0.7), fwidth(m.y).mul(0.7)]
    const kusen = smoothstep(wx.add(0.14), 0.12, keTepi).mul(step(0, keTepi)).mul(dekat)
    dasar.assign(mix(dasar, dasar.mul(1.22).add(0.03), kusen))
    const ambang = kotak(tb, float(0.02), float(0.14), wy).mul(smoothstep(wx.add(0.24), 0.2, px)).mul(dekat)
    dasar.assign(mix(dasar, vec3(0.62, 0.58, 0.52), ambang.mul(0.75)))
    const teduhAmbang = kotak(tb, float(0.14), float(0.42), wy.add(0.08)).mul(smoothstep(wx.add(0.24), 0.2, px)).mul(dekat)
    dasar.mulAssign(float(1).sub(teduhAmbang.mul(0.3)))
    const nomor = acak2(vec2(floor(kolom), floor(baris).add(benih.mul(97))))
    const ac = kotak(tb, float(0.2), float(0.62), wy).mul(kotak(px.add(setengah.mul(lebar)), float(-1), float(0.42), wx)).mul(step(0.62, nomor)).mul(dekat)
    const kisiAc = mix(0.72, 1, step(0.45, fract(m.y.mul(16)))).mul(0.5).add(0.5)
    dasar.assign(mix(dasar, vec3(0.5, 0.5, 0.48).mul(mix(1, kisiAc, smoothstep(0.03, 0.01, wy))), ac))
    // Pembagi daun jendela dan bayangan kusen atas di kaca.
    const daun = garisTengah(px.add(setengah.mul(lebar)), wx).mul(kaca).mul(dekat)
    const dalamKaca = mix(vec3(0.05, 0.058, 0.064), vec3(0.1, 0.118, 0.13), smoothstep(0.02, 0.4, ta.negate()))
    return mix(mix(dasar, dalamKaca, kaca), vec3(0.32, 0.3, 0.27), daun.mul(0.85))
  })()
  // Atap tenda berbentuk limas; mukanya dibuat datar di sini supaya simpulnya bisa dipakai bersama.
  bahan.normalNode = normalize(mix(normalView, normalFlat, polos.mul(float(1).sub(dinding))))
  bahan.roughnessNode = mix(0.93, 0.22, kaca.mul(float(1).sub(jauh)))

  bahan.emissiveNode = Fn(() => {
    const sel = vec2(floor(kolom).add(normalWorldGeometry.x.mul(5).round().mul(31)), floor(baris).add(floor(benih.mul(255)).mul(7)))
    const a = acak2(sel)
    const menyala = step(0.6, a)
    const hangat = mix(vec3(1, 0.62, 0.3), vec3(0.86, 0.92, 1), step(0.86, fract(a.mul(57.3))))
    const terang = mix(0.35, 1, fract(a.mul(133.7)))
    // Di kejauhan jendela individual digantikan rata-ratanya.
    const jendelaMenyala = hangat.mul(mix(menyala.mul(terang), float(0.27), jauh)).mul(kaca).mul(0.62)
    if (!lampuKota) return jendelaMenyala.mul(lampu)
    // Lampu jalan memantul ke dinding yang menghadapnya, dan sedikit ke atap.
    const pendar = texture(lampuKota, uvKota(s)).r
    return jendelaMenyala.add(linearkan(warna.rgb).mul(vec3(1, 0.7, 0.42)).mul(pendar).mul(mix(0.012, 0.06, dinding)).mul(float(1).sub(kaca))).mul(lampu)
  })()
  return bahan
}
