// Membaca GLB jadi (yang sudah dikompres) menjadi titik dunia, untuk diukur ulang.
import { readFileSync } from 'node:fs'
import { type mat4, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, type InstancedMesh } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'

export type Titik = [number, number, number]

export interface Bagian {
  readonly bahan: string
  readonly titik: Titik[]
}

await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })

const kali = (m: mat4, [x, y, z]: number[]): Titik => [
  m[0]! * x! + m[4]! * y! + m[8]! * z! + m[12]!,
  m[1]! * x! + m[5]! * y! + m[9]! * z! + m[13]!,
  m[2]! * x! + m[6]! * y! + m[10]! * z! + m[14]!,
]

function putar([x, y, z, w]: number[], [px, py, pz]: Titik): Titik {
  const [tx, ty, tz] = [2 * (y! * pz - z! * py), 2 * (z! * px - x! * pz), 2 * (x! * py - y! * px)]
  return [px + w! * tx + y! * tz - z! * ty, py + w! * ty + z! * tx - x! * tz, pz + w! * tz + x! * ty - y! * tx]
}

/** Satu entri per primitif dan per instans, dalam koordinat dunia. */
export async function bacaGlb(berkas: string): Promise<Bagian[]> {
  const dok = await io.readBinary(readFileSync(berkas))
  const hasil: Bagian[] = []
  for (const simpul of dok.getRoot().listNodes()) {
    const mesh = simpul.getMesh()
    if (!mesh) continue
    const m = simpul.getWorldMatrix()
    const instans = simpul.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing')
    const [geser, arah, skala] = ['TRANSLATION', 'ROTATION', 'SCALE'].map((n) => instans?.getAttribute(n) ?? null)
    const banyak = geser?.getCount() ?? 1
    for (const p of mesh.listPrimitives()) {
      const posisi = p.getAttribute('POSITION')!
      const bahan = (p.getMaterial()?.getName() ?? '').replace(/\.\d+$/, '')
      const lokal = Array.from({ length: posisi.getCount() }, (_, i) => posisi.getElement(i, [0, 0, 0]) as Titik)
      for (let i = 0; i < banyak; i++) {
        const [g, r, s] = [geser?.getElement(i, []) ?? [0, 0, 0], arah?.getElement(i, []) ?? [0, 0, 0, 1], skala?.getElement(i, []) ?? [1, 1, 1]]
        hasil.push({
          bahan,
          titik: lokal.map(([x, y, z]) => {
            const [a, b, c] = putar(r, [x * s[0]!, y * s[1]!, z * s[2]!])
            return kali(m, [a + g[0]!, b + g[1]!, c + g[2]!])
          }),
        })
      }
    }
  }
  return hasil
}
