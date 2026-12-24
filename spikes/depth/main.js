// Dua bidang sejajar, hijau di depan merah. Piksel merah di area uji berarti z-fighting.
import {
  DepthTexture,
  DoubleSide,
  FloatType,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderTarget,
} from 'three'
import { baca, buatRenderer } from '../renderer.js'

const KASUS = [
  { nama: '2 cm dari 50 m', celah: 0.02, jarak: 50 },
  { nama: '1 m dari 5 km', celah: 1, jarak: 5000 },
  { nama: '1 m dari 20 km', celah: 1, jarak: 20000 },
]

async function ukur() {
  const q = new URLSearchParams(location.search)
  const mode = q.get('mode')
  const { renderer, gpu } = await buatRenderer(q.get('renderer'), {
    antialias: false,
    reversedDepthBuffer: mode.startsWith('terbalik'),
    logarithmicDepthBuffer: mode === 'log',
  })
  // Kanvas WebGL hanya punya kedalaman 24 bit. Mode ini menggambar ke target 32 bit float dulu.
  const { innerWidth: lebar, innerHeight: tinggi } = window
  const target =
    mode === 'terbalik-float'
      ? new WebGLRenderTarget(lebar, tinggi, { depthTexture: new DepthTexture(lebar, tinggi, FloatType) })
      : null
  const ambil = () => {
    if (!target) return baca(renderer.domElement)
    const data = new Uint8Array(lebar * tinggi * 4)
    renderer.readRenderTargetPixels(target, 0, 0, lebar, tinggi, data)
    return { data, width: lebar, height: tinggi }
  }
  const kamera = new PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 30000)
  const hasil = {}
  for (const { nama, celah, jarak } of KASUS) {
    for (const miring of [0, 60]) {
      const scene = new Scene()
      const sisi = jarak * 0.6
      const bidang = (warna, mundur) => {
        const mesh = new Mesh(new PlaneGeometry(sisi, sisi), new MeshBasicMaterial({ color: warna, side: DoubleSide }))
        mesh.rotation.x = (-miring * Math.PI) / 180
        mesh.translateZ(-mundur)
        scene.add(mesh)
        return mesh
      }
      const merahDiBelakang = bidang(0xff0000, celah)
      bidang(0x00ff00, 0)
      let terburuk = 0
      // Beberapa jarak berdekatan, karena z-fighting berubah sesuai pembulatan.
      // Kedua urutan gambar diuji: bila kedalaman seri, bidang yang digambar terakhir menang.
      for (let i = 0; i < 16; i++) {
        merahDiBelakang.renderOrder = i % 2 === 0 ? -1 : 1
        kamera.position.set(0, 0, jarak * (1 + (i >> 1) * 0.0037))
        kamera.updateMatrixWorld()
        if (target) renderer.setRenderTarget(target)
        renderer.render(scene, kamera)
        const { data, width, height } = ambil()
        let [merah, isi] = [0, 0]
        for (let y = Math.floor(height * 0.42); y < height * 0.58; y++) {
          for (let x = Math.floor(width * 0.42); x < width * 0.58; x++) {
            const p = (y * width + x) * 4
            isi++
            if (data[p] > data[p + 1]) merah++
          }
        }
        terburuk = Math.max(terburuk, (merah / isi) * 100)
      }
      hasil[`${nama}, miring ${miring}`] = Number(terburuk.toFixed(2))
    }
  }
  return { gpu, aktif: { terbalik: renderer.reversedDepthBuffer ?? renderer.capabilities?.reversedDepthBuffer, log: renderer.logarithmicDepthBuffer ?? renderer.capabilities?.logarithmicDepthBuffer }, persen_merah: hasil }
}

globalThis.hasil = ukur()
