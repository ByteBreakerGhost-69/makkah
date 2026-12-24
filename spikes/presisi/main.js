// PRD-03 AC-03.3: kubus 1 m di sudut terjauh cakupan, dilihat dari 1 m, dibanding kubus yang sama di titik asal.
import { FloatingOrigin, worldPosition } from '@makkah/geo'
import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene } from 'three'
import vektor from '../../data/vektor-uji-crs.json'
import { baca, buatRenderer } from '../renderer.js'

const SAMPEL = 40

async function ukur() {
  const { renderer, gpu } = await buatRenderer(new URLSearchParams(location.search).get('renderer'), {
    reversedDepthBuffer: true,
  })
  const { x, z } = vektor.vektor.find((v) => v.id === 'cakupan_timur_laut')
  const scene = new Scene()
  scene.background = new Color(0)
  const akar = new Group()
  const kubus = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 0xffffff }))
  kubus.rotation.set(0.2, 0.5, 0.1) // tepi miring membuat pergeseran di bawah satu piksel terukur
  akar.add(kubus)
  scene.add(akar)
  const kamera = new PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 30000)

  /** Titik berat siluet dalam piksel. */
  function siluet(pusat, geser, origin) {
    const o = origin ?? new FloatingOrigin()
    akar.position.set(-o.origin.x, -o.origin.y, -o.origin.z)
    kubus.position.copy(pusat)
    kamera.position.copy(o.toLocal(worldPosition(pusat.x + geser, geser / 2, pusat.z + 1.5 + geser)))
    scene.updateMatrixWorld()
    kamera.updateMatrixWorld()
    renderer.render(scene, kamera)
    const { data, width, height } = baca(renderer.domElement)
    let [luas, mx, my] = [0, 0, 0]
    for (let y = 0, i = 0; y < height; y++) {
      for (let k = 0; k < width; k++, i += 4) {
        luas += data[i]
        mx += data[i] * k
        my += data[i] * y
      }
    }
    return { x: mx / luas, y: my / luas }
  }

  const jauh = worldPosition(x, 0, z)
  const dekat = new FloatingOrigin()
  dekat.update(jauh)
  const tepi = new FloatingOrigin()
  tepi.update(worldPosition(x - 1410, 0, z - 1410))
  const kasus = { 'origin di dekat kamera': dekat, 'origin 1.994 m dari kamera': tepi, 'tanpa origin mengambang': undefined }
  const hasil = {}
  for (const [nama, origin] of Object.entries(kasus)) {
    const selisih = []
    for (let i = 0; i < SAMPEL; i++) {
      const geser = i * 0.00037
      const acuan = siluet(worldPosition(0, 0, 0), geser)
      const uji = siluet(jauh, geser, origin)
      selisih.push([uji.x - acuan.x, uji.y - acuan.y])
    }
    const rentang = (s) => Math.max(...selisih.map((d) => d[s])) - Math.min(...selisih.map((d) => d[s]))
    hasil[nama] = {
      galat_maks_px: +Math.max(...selisih.map((d) => Math.hypot(...d))).toFixed(4),
      getar_px: +Math.hypot(rentang(0), rentang(1)).toFixed(4),
    }
  }
  return { gpu, jarak_dari_kaaba_m: Math.round(Math.hypot(x, z)), hasil }
}

globalThis.hasil = ukur()
