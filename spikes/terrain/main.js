// Uji celah terrain (PRD-07, AC-07.3). Pakai: node spikes/ukur.js "terrain?renderer=webgpu"
//   rok=0      matikan rok, sebagai pembanding: celah harus ditemukan
//   lihat=N    tampilkan satu sudut kamera saja
import { TilesRenderer } from '3d-tiles-renderer/three'
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { baca, buatRenderer, frame } from '../renderer.js'

const q = new URLSearchParams(location.search)
const LANGIT = [255, 0, 255]

/** [nama, x, z, tinggi di atas tanah, x tujuan, z tujuan, tinggi tujuan di atas tanah] */
const SUDUT = [
  ['mataf', 40, 40, 1.7, -300, -300, 2],
  ['pelataran-selatan', 0, 260, 1.7, 0, 0, 5],
  ['atas-haram', 0, 700, 400, 0, 0, 0],
  ['atas-haram-tegak', 0, 0, 900, 0, -60, 0],
  ['abu-qubais', 900, 100, 60, 0, 0, 0],
  ['jabal-nur-kaki', 3300, -3300, 2, 3477, -3905, 0],
  ['jabal-nur-puncak', 3490, -3930, 3, 0, 0, 0],
  ['jabal-nur-samping', 4600, -4700, 150, 3477, -3905, 0],
  ['jabal-thawr', 3300, 6200, 200, 2456, 5039, 0],
  ['mina-barat', 4400, 200, 30, 7000, 1200, 0],
  ['mina-tengah', 6600, 900, 1.7, 8300, 1900, 5],
  ['mina-udara', 6300, 3200, 900, 6600, 800, 0],
  ['muzdalifah', 8800, 4100, 5, 9900, 5200, 0],
  ['arafah-tepi', 13300, 5000, 40, 16380, 7490, 0],
  ['arafah-rahmah', 16500, 7650, 2, 16380, 7490, 10],
  ['arafah-udara', 15500, 11500, 1500, 15500, 7000, 0],
  ['batas-fokus-barat', -1300, -200, 25, -3500, 0, 0],
  ['batas-fokus-selatan', 300, 1700, 25, 600, 3600, 0],
  ['kota-udara', -4000, 6000, 2500, 3000, 0, 0],
  ['seluruh-cakupan', 3500, 14000, 9000, 3500, 1000, 0],
]

/**
 * Permukaan kisi tinggi tidak punya kolong. Bila kamera tidak miring dan sebuah piksel mengenai tanah,
 * semua piksel di bawahnya juga mengenai tanah. Jadi warna langit di bawah tanah berarti celah.
 */
function cariCelah({ data, width, height }) {
  let celah = 0
  let tanah = 0
  for (let x = 0; x < width; x++) {
    let sudahTanah = false
    for (let y = 0; y < height; y++) {
      const i = (y * width + x) * 4
      const langit = LANGIT.every((v, c) => Math.abs(v - data[i + c]) <= 8)
      if (!langit) {
        sudahTanah = true
        tanah++
      } else if (sudahTanah) celah++
    }
  }
  return { celah, tanah_persen: Math.round((tanah / (width * height)) * 100) }
}

async function jalankan() {
  const alat = await buatRenderer(q.get('renderer'), { reversedDepthBuffer: true, antialias: false })
  const scene = new Scene()
  scene.background = new Color().setRGB(...LANGIT.map((v) => v / 255), 'srgb')
  const matahari = new DirectionalLight(0xffffff, 3)
  matahari.position.set(-1, 1, -0.6)
  scene.add(matahari, new HemisphereLight(0xffffff, 0x998877, 0.8))
  const kamera = new PerspectiveCamera(60, innerWidth / innerHeight, 0.5, 60000)

  const tiles = new TilesRenderer('/terrain-out/tileset.json')
  tiles.group.rotation.x = -Math.PI / 2
  tiles.errorTarget = Number(q.get('galat') ?? 8)
  tiles.setCamera(kamera)
  tiles.setResolution(kamera, innerWidth, innerHeight)
  scene.add(tiles.group)
  let galatMuat = 0
  tiles.addEventListener('load-error', () => galatMuat++)
  tiles.addEventListener('load-model', ({ scene: model }) => {
    if (q.get('rok') !== '0') return
    model.traverse((o) => {
      if (o.isMesh) o.geometry.setDrawRange(0, (o.userData.segitiga_permukaan ?? o.parent.userData.segitiga_permukaan) * 3)
    })
  })

  const mantap = async () => {
    const batas = performance.now() + 20000
    for (let diam = 0; diam < 4; ) {
      kamera.updateMatrixWorld()
      tiles.update()
      alat.renderer.render(scene, kamera)
      await alat.tunggu()
      await frame()
      const { downloading = 0, parsing = 0, queued = 0 } = tiles.stats
      diam = tiles.root && downloading + parsing + queued === 0 ? diam + 1 : 0
      if (performance.now() > batas) throw new Error(`petak tidak selesai: ${JSON.stringify(tiles.stats)}`)
    }
  }
  const sinar = new Raycaster()
  const tanahDi = (x, z) => {
    sinar.set(new Vector3(x, 5000, z), new Vector3(0, -1, 0))
    const [kena] = sinar.intersectObject(tiles.group, true)
    if (!kena) throw new Error(`tidak ada tanah di ${x}, ${z}`)
    return kena.point.y
  }

  const pilih = q.has('lihat') ? [SUDUT[Number(q.get('lihat'))]] : SUDUT
  const hasil = {}
  const tingkat = new Set()
  let jumlahCelah = 0
  for (const [nama, x, z, naik, tx, tz, tNaik] of pilih) {
    // Tinggi tanah berubah saat petak halus datang, jadi kamera ditempatkan dua kali.
    kamera.position.set(x, 3000, z)
    kamera.lookAt(x, 0, z - 1)
    await mantap()
    const y = tanahDi(x, z)
    kamera.position.set(x, y + naik, z)
    kamera.lookAt(tx, tanahDi(tx, tz) + tNaik, tz)
    await mantap()
    kamera.position.y = tanahDi(x, z) + naik
    await mantap()
    alat.renderer.render(scene, kamera)
    const { celah, tanah_persen } = cariCelah(baca(alat.renderer.domElement))
    const tampak = [...tiles.visibleTiles].map((t) => Number(/(\d)-\d+-\d+\.glb/.exec(t.content.uri)[1]))
    for (const t of tampak) tingkat.add(t)
    jumlahCelah += celah
    hasil[nama] = { celah, tanah_persen, petak: tampak.length, tingkat: [...new Set(tampak)].toSorted().join(''), segitiga: alat.renderer.info.render.triangles }
  }
  return { gpu: alat.gpu, sudut: pilih.length, piksel_celah: jumlahCelah, tingkat_terpakai: [...tingkat].toSorted().join(''), galatMuat, hasil }
}

globalThis.hasil = await jalankan().catch((e) => ({ GAGAL: `${e.message}\n${e.stack}` }))
