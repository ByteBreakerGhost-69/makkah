import { type Texture, Vector2 } from 'three'
import {
  cameraPosition,
  cameraViewMatrix,
  clamp,
  Fn,
  length,
  mix,
  normalize,
  normalWorldGeometry,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import { MeshStandardNodeMaterial, type Node } from 'three/webgpu'

/** Sama dengan pipeline/terrain/wilayah.py. */
const X0 = -13_940
const Z0 = -16_031
const SISI = 34_816
/** Sama dengan PUTIH di pipeline/imagery/tekstur.py. */
const PUTIH = 0.62

/** Titik asal mengambang dan waktu, dipakai bersama semua bahan dunia. */
export class SeragamDunia {
  readonly asal = uniform(new Vector2())
  /** Posisi dunia mendatar (x, z) dari titik yang sedang digambar. */
  readonly xz = positionWorld.xz.add(this.asal)
}

/** Koordinat 0 sampai 1 di peta seluruh wilayah: citra dan cahaya jalan. */
export const uvKota = (s: SeragamDunia) => s.xz.sub(vec2(X0, Z0)).div(SISI)

const tinggiBintik = (derau: Texture, q: Node<'vec2'>) => {
  const d = texture(derau, q)
  return d.g.mul(0.9).add(d.b.mul(0.35))
}

export function buatBahanTanah(s: SeragamDunia, citra: Texture, lampuKota: Texture | null, derau: Texture, lampu: Node<'float'>) {
  const bahan = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 })
  bahan.name = 'tanah'
  const uv = uvKota(s)
  const jarak = length(positionWorld.sub(cameraPosition)).toVar('jarakTanah')
  // Derau dibaca di koordinat lokal modulo 256 m supaya presisinya tetap bagus jauh dari Ka'bah.
  const p = s.xz.mod(1024)

  bahan.colorNode = Fn(() => {
    const dasar = texture(citra, uv).rgb.mul(PUTIH).toVar()
    const besar = texture(derau, p.div(256)).r
    const sedang = texture(derau, p.div(32)).g
    const halus = texture(derau, p.div(4)).b
    const curam = smoothstep(0.9, 0.62, normalWorldGeometry.y)
    const dekat = smoothstep(1400, 120, jarak)
    const rapat = smoothstep(90, 6, jarak)
    // Batuan berlapis di lereng: garis mengikuti ketinggian, digoyang derau.
    const lapis = texture(derau, vec2(positionWorld.y.div(38).add(besar.mul(0.35)), besar)).g
    const batu = mix(0.72, 1.16, lapis).mul(mix(1, 0.86, curam))
    const kasar = mix(1, mix(0.78, 1.24, besar).mul(mix(0.84, 1.16, sedang)), dekat)
    dasar.mulAssign(kasar)
    dasar.mulAssign(mix(1, batu, curam.mul(dekat)))
    dasar.mulAssign(mix(1, mix(0.8, 1.2, halus), rapat))
    return clamp(dasar, 0.01, 0.8)
  })()

  bahan.normalNode = Fn(() => {
    // Tonjolan kecil dari selisih derau di tiga titik. Turunan layar (dFdx) membuat bintik 2 x 2 piksel.
    const kuat = smoothstep(120, 6, jarak).mul(smoothstep(0.96, 0.7, normalWorldGeometry.y).mul(0.42).add(0.09))
    const LANGKAH = 0.011
    const q = p.div(9)
    const h = tinggiBintik(derau, q)
    const miring = vec2(tinggiBintik(derau, q.add(vec2(LANGKAH, 0))).sub(h), tinggiBintik(derau, q.add(vec2(0, LANGKAH))).sub(h)).div(LANGKAH * 9).mul(kuat)
    return normalize(normalWorldGeometry.sub(vec3(miring.x, 0, miring.y))).transformDirection(cameraViewMatrix)
  })()

  if (lampuKota) {
    // Pantulan lampu jalan di aspal dan dinding gang pada malam hari.
    const pendar = texture(lampuKota, uv).r
    bahan.emissiveNode = vec3(1, 0.66, 0.34).mul(pendar.mul(pendar)).mul(0.2).mul(lampu).mul(mix(0.3, 1, smoothstep(120, 1100, jarak)))
  }
  return bahan
}
