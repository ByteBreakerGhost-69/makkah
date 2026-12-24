import { TilesRenderer } from '3d-tiles-renderer/three'
import { TilesFadePlugin } from '3d-tiles-renderer/three/plugins'
import {
  Color,
  DepthTexture,
  DirectionalLight,
  FloatType,
  HalfFloatType,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  WebGLRenderTarget,
} from 'three'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { baca, buatRenderer, frame, ringkas } from '../renderer.js'

const q = new URLSearchParams(location.search)
const LATAR = [0x88, 0xaa, 0xcc]

async function siapkan({ pudar } = {}) {
  const kedalaman = q.get('kedalaman')
  const alat = await buatRenderer(q.get('renderer'), {
    reversedDepthBuffer: kedalaman?.startsWith('terbalik'),
    logarithmicDepthBuffer: kedalaman === 'log',
  })
  const scene = new Scene()
  scene.background = new Color().setRGB(...LATAR.map((v) => v / 255), 'srgb')
  const matahari = new DirectionalLight(0xffffff, 3)
  matahari.position.set(1, 2, 1.5)
  scene.add(matahari, new HemisphereLight(0xffffff, 0x998877, 1))
  const kamera = new PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 30000)

  const tiles = new TilesRenderer('/tile/tileset.json')
  if (pudar) {
    const Plugin = q.get('shader') === 'tsl' ? (await import('./pudar-tsl.js')).PudarTsl : TilesFadePlugin
    tiles.registerPlugin(new Plugin({ fadeDuration: pudar, fadeRootTiles: true }))
  }
  tiles.group.rotation.x = -Math.PI / 2
  tiles.errorTarget = 8
  tiles.setCamera(kamera)
  tiles.setResolution(kamera, innerWidth, innerHeight)
  scene.add(tiles.group)

  const hitung = { dimuat: 0, dibuang: 0, galat: 0 }
  tiles.addEventListener('load-model', () => hitung.dimuat++)
  tiles.addEventListener('dispose-model', () => hitung.dibuang++)
  tiles.addEventListener('load-error', () => hitung.galat++)

  const lihat = (x, y, z, tx, ty, tz) => {
    kamera.position.set(x, y, z)
    kamera.lookAt(tx, ty, tz)
    kamera.updateMatrixWorld()
  }
  let gambar = () => alat.renderer.render(scene, kamera)
  if (kedalaman === 'terbalik-float') {
    // WebGL: gambar ke target MSAA dengan kedalaman float 32 bit, lalu salin ke kanvas.
    const target = new WebGLRenderTarget(innerWidth, innerHeight, {
      type: HalfFloatType,
      samples: 4,
      depthTexture: new DepthTexture(innerWidth, innerHeight, FloatType),
    })
    const salin = new OutputPass()
    gambar = () => {
      alat.renderer.setRenderTarget(target)
      alat.renderer.render(scene, kamera)
      alat.renderer.setRenderTarget(null)
      salin.renderToScreen = true
      salin.render(alat.renderer, null, target)
    }
  }
  const langkah = () => {
    tiles.update()
    gambar()
  }
  const mantap = async () => {
    const batas = performance.now() + 40000
    for (let diam = 0; diam < 15; ) {
      langkah()
      // Tanpa menunggu, antrean GPU menumpuk karena vsync dimatikan.
      await alat.tunggu()
      await frame()
      const { downloading = 0, parsing = 0, queued = 0 } = tiles.stats
      diam = tiles.root && downloading + parsing + queued === 0 ? diam + 1 : 0
      if (performance.now() > batas) throw new Error(`tile tidak selesai: ${JSON.stringify(tiles.stats)}`)
    }
  }
  return { ...alat, scene, kamera, tiles, hitung, lihat, langkah, mantap }
}

function heap() {
  globalThis.gc?.()
  return Math.round(performance.memory.usedJSHeapSize / 1e5) / 10
}

/** Persentase piksel latar setelah pudar berjalan. `paksa` mengunci pudar di satu nilai. */
async function persenLatar(durasi, paksa) {
  const a = await siapkan({ pudar: durasi })
  a.lihat(0, 700, 1, 0, 0, 0)
  await a.mantap()
  const selesai = performance.now() + 1000
  while (performance.now() < selesai) {
    a.langkah()
    await frame()
  }
  if (paksa) {
    // oxlint-disable-next-line no-underscore-dangle
    const { _fadeMaterialManager: pengelola } = a.tiles.plugins.find((p) => p instanceof TilesFadePlugin)
    for (const tile of a.tiles.group.children) pengelola.setFade(tile, paksa, 0)
  }
  // Pipeline WebGPU dibuat asinkron, jadi beri beberapa frame.
  for (let i = 0; i < 10; i++) {
    a.renderer.render(a.scene, a.kamera)
    await frame()
  }
  a.renderer.render(a.scene, a.kamera)
  const { data } = baca(a.renderer.domElement)
  let latar = 0
  for (let i = 0; i < data.length; i += 4) if (LATAR.every((v, c) => Math.abs(v - data[i + c]) <= 3)) latar++
  a.renderer.domElement.remove()
  return Number(((latar / (data.length / 4)) * 100).toFixed(1))
}

const uji = {
  async gambar() {
    const a = await siapkan()
    a.lihat(0, 220, 620, 0, 0, -100)
    const mulai = performance.now()
    await a.mantap()
    const muat_ms = Math.round(performance.now() - mulai)
    a.langkah()
    const { render } = a.renderer.info
    return { gpu: a.gpu, muat_ms, ...a.hitung, tampak: a.tiles.visibleTiles.size, segitiga: render.triangles, drawCall: render.drawCalls ?? render.calls }
  },

  async fps() {
    const a = await siapkan()
    const putar = (t) => a.lihat(500 * Math.sin(t), 220, 500 * Math.cos(t), 0, 0, 0)
    for (let i = 0; i < 6; i++) {
      putar((i / 6) * 2 * Math.PI)
      await a.mantap()
    }
    // GPU ditunggu sekali per 10 frame, supaya jeda sinkronisasi tidak dihitung sebagai waktu gambar.
    const [N, KELOMPOK] = [Number(q.get('n') ?? 40), 10]
    const [cpu, penuh] = [[], []]
    const render = {}
    for (let i = 0; i < N; i++) {
      await frame()
      await a.tunggu()
      const t0 = performance.now()
      let waktuCpu = 0
      for (let k = 0; k < KELOMPOK; k++) {
        putar(((i + k / KELOMPOK) / N) * 2 * Math.PI)
        const t1 = performance.now()
        a.langkah()
        waktuCpu += performance.now() - t1
      }
      const info = a.renderer.info.render
      // WebGPURenderer menjumlahkan semua render dalam satu frame animasi.
      const bagi = info.drawCalls === undefined ? 1 : KELOMPOK
      Object.assign(render, { segitiga: info.triangles / bagi, drawCall: (info.drawCalls ?? info.calls) / bagi })
      await a.tunggu()
      cpu.push(waktuCpu / KELOMPOK)
      penuh.push((performance.now() - t0) / KELOMPOK)
    }
    return { cpu_ms: ringkas(cpu), frame_ms: ringkas(penuh), ...render }
  },

  async memori() {
    const a = await siapkan()
    const memori = () => {
      const { geometries, textures, total } = a.renderer.info.memory
      return { geometries, textures, ...(total !== undefined && { byte: total }) }
    }
    Object.assign(a.tiles.lruCache, { minSize: 20, maxSize: 40 })
    // Garis dasar diambil setelah adegan tanpa tile pernah digambar.
    a.scene.remove(a.tiles.group)
    a.renderer.render(a.scene, a.kamera)
    await a.tunggu()
    const awal = memori()
    a.scene.add(a.tiles.group)
    const siklus = []
    for (let s = 0; s < Number(q.get('siklus') ?? 3); s++) {
      for (let i = 0; i < 16; i++) {
        const [x, z] = [-1120 + (i % 4) * 740, -1120 + Math.floor(i / 4) * 740]
        a.lihat(x, 90, z + 120, x, 0, z)
        await a.mantap()
      }
      siklus.push({ ...a.hitung, ...memori(), heap_mb: heap() })
    }
    a.scene.remove(a.tiles.group)
    a.tiles.dispose()
    for (let i = 0; i < 10; i++) {
      a.renderer.render(a.scene, a.kamera)
      await frame()
    }
    await a.tunggu()
    return { awal, siklus, akhir: { ...a.hitung, ...memori(), heap_mb: heap() } }
  },

  /** Pudar dikunci di 40%. Bila shader-nya bekerja, latar lebih banyak terlihat daripada saat selesai. */
  async pudar() {
    return { pudar_40_persen: await persenLatar(100, 0.4), selesai: await persenLatar(100) }
  },
}

globalThis.hasil = uji[q.get('uji')]()
