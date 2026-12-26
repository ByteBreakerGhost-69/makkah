import { Group, type Material, Mesh, type PerspectiveCamera, type Scene } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { WebGPURenderer } from 'three/webgpu'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import type { SumberPetak } from './petak.ts'

/**
 * Mengompilasi semua shader selagi petak pertama masih diunduh. Tiap tileset punya pemanas.glb berisi
 * satu muka untuk tiap bahannya, dengan susunan atribut yang sama dengan petak asli.
 */
export async function panaskan(renderer: WebGPURenderer, scene: Scene, kamera: PerspectiveCamera, sumber: readonly SumberPetak[]) {
  const pemuat = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  await Promise.all(
    sumber.map(async (s) => {
      const { scene: isi } = await pemuat.loadAsync(s.url.replace(/tileset\.json$/, 'pemanas.glb'))
      const mesh: Mesh[] = []
      isi.traverse((o) => {
        if (!(o instanceof Mesh)) return
        const lama = o.material as Material
        o.material = typeof s.bahan === 'function' ? s.bahan(lama.name) : s.bahan
        o.castShadow = o.receiveShadow = true
        o.frustumCulled = false
        lama.dispose()
        mesh.push(o)
      })
      // Dibagi beberapa kelompok supaya halaman tetap sempat menggambar di antaranya.
      for (let i = 0; i < mesh.length; i += 12) {
        const kelompok = new Group()
        kelompok.add(...mesh.slice(i, i + 12))
        await renderer.compileAsync(kelompok, kamera, scene)
      }
      for (const m of mesh) m.geometry.dispose()
    }),
  )
}
