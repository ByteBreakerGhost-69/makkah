import {
  Color,
  DirectionalLight,
  GridHelper,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import type { EngineBridge, EventEngine, PerintahEngine } from './bridge.ts'
import { Bus } from './bus.ts'
import { buatKubusUji } from './kubus-uji.ts'

const PUTAR_RAD_PER_DETIK = 0.4

/**
 * Memasang kanvas di dalam `wadah` dan mulai merender.
 * Melempar galat bila browser tidak menyediakan WebGL. Pilihan renderer final ada di PRD-02.
 */
export function buatEngine(wadah: HTMLElement): EngineBridge {
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  wadah.append(renderer.domElement)

  const scene = new Scene()
  scene.background = new Color(0xe9e4da)
  const kubus = buatKubusUji()
  const lantai = new GridHelper(10, 10, 0x8c8375, 0xc9c1b3)
  const matahari = new DirectionalLight(0xffffff, 2.5)
  matahari.position.set(3, 5, 2)
  scene.add(kubus.mesh, lantai, matahari, new HemisphereLight(0xffffff, 0xb8a68c, 1.5))

  const kamera = new PerspectiveCamera(45, 1, 0.1, 100)
  kamera.position.set(2.2, 1.7, 2.8)
  kamera.lookAt(0, 0.5, 0)

  const bus = new Bus<EventEngine>()
  let jeda = false
  let siap = false
  let waktuLalu: number | undefined

  function gambar(waktu: number) {
    const selang = waktuLalu === undefined ? 0 : (waktu - waktuLalu) / 1000
    waktuLalu = waktu
    if (!jeda) kubus.mesh.rotation.y += selang * PUTAR_RAD_PER_DETIK
    renderer.render(scene, kamera)
    if (!siap) {
      siap = true
      const { calls, triangles } = renderer.info.render
      bus.kirim({ jenis: 'siap', drawCall: calls, segitiga: triangles })
    }
  }

  const pengamat = new ResizeObserver(() => {
    const { clientWidth: lebar, clientHeight: tinggi } = wadah
    if (lebar === 0 || tinggi === 0) return
    kamera.aspect = lebar / tinggi
    kamera.updateProjectionMatrix()
    renderer.setSize(lebar, tinggi)
    // Mengubah ukuran mengosongkan kanvas, jadi gambar ulang sebelum layar dicat.
    renderer.render(scene, kamera)
  })
  pengamat.observe(wadah)
  renderer.setAnimationLoop(gambar)

  return {
    perintah(perintah: PerintahEngine) {
      jeda = perintah.jenis === 'jeda'
    },
    pada: (pendengar) => bus.pada(pendengar),
    dispose() {
      renderer.setAnimationLoop(null)
      pengamat.disconnect()
      bus.kosongkan()
      kubus.dispose()
      lantai.dispose()
      matahari.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
