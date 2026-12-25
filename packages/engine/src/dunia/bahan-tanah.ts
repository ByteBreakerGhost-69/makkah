import { type Texture, Vector2 } from 'three'
import {
  abs,
  cameraPosition,
  clamp,
  dFdx,
  dFdy,
  dot,
  Fn,
  length,
  max,
  mix,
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

export function buatBahanTanah(s: SeragamDunia, citra: Texture, lampuKota: Texture | null, derau: Texture, lampu: Node<'float'>) {
  const bahan = new MeshStandardNodeMaterial({ roughness: 1, metalness: 0 })
  bahan.name = 'tanah'
  const uv = s.xz.sub(vec2(X0, Z0)).div(SISI)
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
    // Tonjolan dari turunan layar; hanya di dekat kamera, supaya tidak berkerlip di kejauhan.
    const kuat = smoothstep(160, 8, jarak).mul(smoothstep(0.96, 0.7, normalWorldGeometry.y).mul(0.9).add(0.12))
    const h = texture(derau, p.div(11)).g.mul(0.9).add(texture(derau, p.div(3)).b.mul(0.28)).mul(kuat)
    const [px, py] = [dFdx(positionWorld), dFdy(positionWorld)]
    const n = normalWorldGeometry
    const [r1, r2] = [py.cross(n), n.cross(px)]
    const det = dot(px, r1)
    const gradien = det.sign().mul(dFdx(h).mul(r1).add(dFdy(h).mul(r2)))
    return max(abs(det), 1e-9).mul(n).sub(gradien).normalize().transformDirection(cameraViewMatrixNode)
  })()

  if (lampuKota) {
    // Pantulan lampu jalan di aspal dan dinding gang pada malam hari.
    const pendar = texture(lampuKota, uv).r
    bahan.emissiveNode = vec3(1, 0.72, 0.42).mul(pendar.mul(pendar)).mul(0.16).mul(lampu)
  }
  return bahan
}

import { cameraViewMatrix as cameraViewMatrixNode } from 'three/tsl'
