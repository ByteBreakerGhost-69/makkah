import type { Texture } from 'three'
import {
  abs,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  float,
  Fn,
  fract,
  fwidth,
  length,
  mix,
  positionView,
  positionWorld,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { MeshStandardNodeMaterial, type Node } from 'three/webgpu'
import { type SeragamDunia, uvKota } from './bahan-tanah.ts'

/** Sama dengan pipeline/roads/build.py. */
const U_MAKS = 32
const V_MAKS = 2048
const UJUNG_MAKS = 25.5
/** Seberapa dekat pita ditarik ke kamera, sebagai bagian dari jaraknya. */
const TARIK = 0.004

/**
 * Aspal dengan marka. Terrain di kejauhan lebih kasar dari yang diikuti pita, jadi pita ditarik
 * sedikit ke arah kamera di sepanjang garis pandang: letaknya di layar tetap, hanya kedalamannya maju.
 */
export function buatBahanJalan(s: SeragamDunia, lampuKota: Texture | null, derau: Texture, lampu: Node<'float'>) {
  const bahan = new MeshStandardNodeMaterial({ metalness: 0 })
  bahan.name = 'jalan'
  bahan.vertexNode = cameraProjectionMatrix.mul(vec4(positionView.mul(1 - TARIK), 1))
  bahan.normalNode = vec3(0, 1, 0).transformDirection(cameraViewMatrix)

  const data = attribute<'vec4'>('color', 'vec4')
  const setengah = data.r.mul(U_MAKS)
  const kaki = step(0.5, data.g)
  const ujung = data.b.mul(UJUNG_MAKS)
  const u = uv().x.sub(0.5).mul(2 * U_MAKS)
  const v = uv().y.mul(V_MAKS)
  const jarak = length(positionWorld.sub(cameraPosition))
  const p = s.xz.mod(1024)

  bahan.colorNode = Fn(() => {
    const besar = texture(derau, p.div(47)).r
    const halus = texture(derau, p.div(3)).b
    const aspal = vec3(0.105, 0.1, 0.094).mul(mix(0.8, 1.35, besar))
    const paving = vec3(0.4, 0.37, 0.33).mul(mix(0.86, 1.1, besar))
    const warna = mix(aspal, paving, kaki).toVar()
    warna.mulAssign(mix(1, mix(0.82, 1.18, halus), smoothstep(60, 4, jarak)))
    // Debu gurun menumpuk di tepi, jadi pinggir jalan menyatu dengan tanah.
    const tepi = setengah.sub(abs(u))
    const debu = smoothstep(mix(0.5, 1.6, besar), 0, tepi).mul(0.62)
    warna.assign(mix(warna, vec3(0.36, 0.29, 0.21), debu))
    // Garis tengah putus-putus dan garis tepi hanya di jalan besar, dan berhenti di persimpangan.
    const besarJalan = step(4.3, setengah).mul(float(1).sub(kaki)).mul(smoothstep(9, 13, ujung))
    const w = fwidth(u).mul(0.7).add(0.001)
    const garis = (d: Node<'float'>, lebar: number) => smoothstep(float(lebar).add(w), float(lebar), d).mul(smoothstep(1.4, 0.35, w))
    const putus = step(fract(v.div(12)), 0.36)
    const tengah = garis(abs(u), 0.075).mul(putus)
    const pinggir = garis(abs(tepi.sub(0.55)), 0.07)
    warna.assign(mix(warna, vec3(0.62, 0.6, 0.55), tengah.max(pinggir).mul(besarJalan).mul(mix(0.5, 0.95, halus))))
    return warna
  })()
  bahan.roughnessNode = float(0.92)

  if (lampuKota) {
    // Kolam cahaya tiang lampu tiap 32 m, di atas pendar yang sama dengan terrain.
    const pendar = texture(lampuKota, uvKota(s)).r
    const tiang = length(vec2(fract(v.div(32)).sub(0.5).mul(32), u.mul(1.2)))
    const kolam = mix(0.1, 0.8, smoothstep(15, 1, tiang)).mul(smoothstep(1100, 200, jarak)).add(smoothstep(200, 1100, jarak))
    bahan.emissiveNode = vec3(1, 0.66, 0.34).mul(pendar.mul(pendar)).mul(0.17).mul(kolam).mul(lampu)
  }
  return bahan
}
