import {
  ACESFilmicToneMapping,
  Group,
  ImageBitmapLoader,
  LinearFilter,
  LinearMipmapLinearFilter,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
} from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { FloatingOrigin, jamMakkah, worldPosition } from '@makkah/geo'
import type { EngineBridge, EventEngine, PerintahEngine, Statistik } from './bridge.ts'
import { Bus } from './bus.ts'
import { Pencahayaan } from './cahaya/pencahayaan.ts'
import { BahanLandmark } from './dunia/bahan-landmark.ts'
import { buatBahanKota } from './dunia/bahan-kota.ts'
import { buatBahanTanah, SeragamDunia } from './dunia/bahan-tanah.ts'
import { buatDerau } from './dunia/noise.ts'
import { Petak } from './dunia/petak.ts'
import { Kendali, type Medan } from './kamera/kendali.ts'
import { keUrl, type Pose, putar, selisihArah } from './kamera/pose.ts'
import { KUALITAS, lebihRendah, PenjagaFrame, type TingkatKualitas } from './kualitas.ts'
import { PendengarMasukan } from './masukan.ts'

export interface OpsiEngine {
  /** Alamat folder dunia, diakhiri garis miring. */
  readonly dunia: string
  readonly pose: Pose
  readonly waktu: number
  readonly tingkat?: TingkatKualitas
  readonly kurangiGerak?: boolean
  /** Waktu beku, tanpa penurunan kualitas, dan tanpa gerak sendiri, untuk tangkapan layar yang berulang. */
  readonly harness?: boolean
  readonly paksaWebGL?: boolean
}

interface Rilis {
  terrain: string
  kota: string
  landmark: string
  citra2k: string
  citra4k: string
  lampu?: string
}

const FOV = 60
/** Layar potret tetap mendapat sudut pandang mendatar yang cukup. */
const FOV_DATAR_MIN = 50
const DEKAT = 0.1
const JAUH = 60_000
const ANGGARAN_MS = 38
const rad = Math.PI / 180

async function muatTekstur(url: string): Promise<Texture> {
  const pemuat = new ImageBitmapLoader()
  pemuat.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const t = new Texture(await pemuat.loadAsync(url))
  t.colorSpace = SRGBColorSpace
  t.flipY = false
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

/** Melempar galat bila perangkat tidak punya WebGPU maupun WebGL 2. */
export async function buatEngine(wadah: HTMLElement, opsi: OpsiEngine): Promise<EngineBridge> {
  const bus = new Bus<EventEngine>()
  const jawaban = await fetch(`${opsi.dunia}rilis.json`)
  if (!jawaban.ok) throw new Error(`rilis.json: HTTP ${jawaban.status}`)
  const rilis = (await jawaban.json()) as Rilis

  let tingkat: TingkatKualitas = opsi.tingkat ?? 'sedang'
  let otomatis = opsi.tingkat === undefined
  let kualitas = KUALITAS[tingkat]

  const renderer = new WebGPURenderer({
    antialias: kualitas.msaa,
    reversedDepthBuffer: true,
    forceWebGL: opsi.paksaWebGL ?? false,
  })
  await renderer.init()
  renderer.toneMapping = ACESFilmicToneMapping
  const kanvas = renderer.domElement
  kanvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'
  wadah.append(kanvas)

  const scene = new Scene()
  const dunia = new Group()
  scene.add(dunia)
  const kamera = new PerspectiveCamera(FOV, 1, DEKAT, JAUH)
  const asal = new FloatingOrigin()
  const seragam = new SeragamDunia()

  const cahaya = new Pencahayaan(scene, scene, renderer, kualitas)
  const derau = buatDerau()
  const citra = await muatTekstur(opsi.dunia + rilis[kualitas.citra])
  const lampuKota = rilis.lampu ? await muatTekstur(opsi.dunia + rilis.lampu) : null
  const bahanTanah = buatBahanTanah(seragam, citra, lampuKota, derau, cahaya.lampu)
  const bahanKota = buatBahanKota(seragam, derau, cahaya.lampu)
  const bahanLandmark = new BahanLandmark(seragam, cahaya.langit, derau, cahaya.lampu)
  const petak = new Petak(
    [
      { nama: 'terrain', url: opsi.dunia + rilis.terrain, bahan: bahanTanah, membayangi: true, longgar: 0.7 },
      { nama: 'kota', url: opsi.dunia + rilis.kota, bahan: bahanKota, membayangi: true, longgar: 1 },
      { nama: 'landmark', url: opsi.dunia + rilis.landmark, bahan: (nama) => bahanLandmark.ambil(nama), membayangi: true, longgar: 1 },
    ],
    kamera,
    kualitas,
  )
  dunia.add(petak.grup)

  const sinar = new Raycaster()
  const [titikA, titikB, turun] = [new Vector3(), new Vector3(), new Vector3(0, -1, 0)]
  const medan: Medan = {
    lantai(x, z, dari) {
      const lokal = asal.toLocal(worldPosition(x, Math.min(dari + 0.6, 4000), z))
      sinar.set(titikA.set(lokal.x, lokal.y, lokal.z), turun)
      sinar.near = 0
      sinar.far = 6000
      if (Math.hypot(x, z) < 700) {
        const [marmer] = petak.sinar('landmark', sinar)
        if (marmer && marmer.point.y + asal.origin.y < dari + 0.6) return marmer.point.y + asal.origin.y
      }
      let [kena] = petak.sinar('terrain', sinar)
      if (!kena) {
        // Kaki sudah di bawah tanah, misalnya saat petak yang lebih halus baru datang.
        sinar.ray.origin.y = 3000
        ;[kena] = petak.sinar('terrain', sinar)
      }
      return kena ? kena.point.y + asal.origin.y : undefined
    },
    geser: (_ax, _az, bx, bz) => ({ x: bx, z: bz }),
  }
  const kendali = new Kendali(medan, opsi.pose)
  kendali.kurangiGerak = opsi.kurangiGerak ?? false
  const masukan = new PendengarMasukan(kanvas, kendali)

  let [lebar, tinggi] = [1, 1]
  let kotor = true
  let jeda = false
  let siap = false
  let hilang = false
  let digambar = 0
  let msFrame = 0
  let waktuDunia = opsi.waktu
  let waktuHidup = false
  let jamLalu = performance.now()
  let langitLalu = Number.NaN
  let kameraLalu = 0
  let kameraKotor = true
  let diam = 0
  const penjaga = new PenjagaFrame(ANGGARAN_MS)
  const minta = () => {
    kotor = true
  }
  petak.onBerubah = () => {
    kotor = true
    cahaya.tandaiBayanganKotor()
  }
  petak.onJaringan = (() => {
    let lalu = false
    return (putus: boolean) => {
      if (putus !== lalu) bus.kirim({ jenis: 'jaringan', putus })
      lalu = putus
    }
  })()

  function terapkanUkuran() {
    const rasio = Math.min(window.devicePixelRatio || 1, kualitas.piksel)
    renderer.setPixelRatio(rasio)
    renderer.setSize(lebar, tinggi, false)
    kamera.aspect = lebar / tinggi
    const datar = 2 * Math.atan(Math.tan((FOV * rad) / 2) * kamera.aspect)
    kamera.fov = datar < FOV_DATAR_MIN * rad ? (2 * Math.atan(Math.tan((FOV_DATAR_MIN * rad) / 2) / kamera.aspect)) / rad : FOV
    kamera.updateProjectionMatrix()
    masukan.derajatPerPiksel = kamera.fov / tinggi
    minta()
  }
  const pengamat = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = wadah
    if (clientWidth === 0 || clientHeight === 0) return
    ;[lebar, tinggi] = [clientWidth, clientHeight]
    terapkanUkuran()
  })
  ;[lebar, tinggi] = [Math.max(1, wadah.clientWidth), Math.max(1, wadah.clientHeight)]
  terapkanUkuran()
  pengamat.observe(wadah)

  function setKualitas(t: TingkatKualitas) {
    if (t === tingkat) return
    tingkat = t
    kualitas = KUALITAS[t]
    cahaya.setKualitas(kualitas)
    petak.setKualitas(kualitas)
    // Lampu berganti simpul bayangan, jadi shader yang memakainya harus dibangun ulang.
    for (const b of [bahanTanah, bahanKota, ...bahanLandmark.semua]) b.needsUpdate = true
    terapkanUkuran()
    bus.kirim({ jenis: 'kualitas', tingkat, otomatis })
  }

  const pandang = new Vector3()
  function letakkanKamera() {
    const p = kendali.pose
    const di = worldPosition(p.x, p.y, p.z)
    if (asal.update(di)) {
      dunia.position.set(-asal.origin.x, -asal.origin.y, -asal.origin.z)
      dunia.updateMatrixWorld(true)
      cahaya.tandaiBayanganKotor()
    }
    seragam.asal.value.set(asal.origin.x, asal.origin.z)
    const l = asal.toLocal(di)
    kamera.position.set(l.x, l.y, l.z)
    kamera.rotation.set(p.sudut * rad, -p.arah * rad, 0, 'YXZ')
    kamera.updateMatrixWorld()
    kamera.getWorldDirection(pandang)
  }

  function kirimKamera(sekarang: number) {
    if (!kameraKotor || sekarang - kameraLalu < 100) return
    kameraLalu = sekarang
    kameraKotor = false
    const p = kendali.pose
    const keKaabah = putar((Math.atan2(-p.x, p.z) * 180) / Math.PI)
    bus.kirim({
      jenis: 'kamera',
      keadaan: { pose: { ...p }, jarakKaabah: Math.hypot(p.x, p.z), arahKaabah: selisihArah(p.arah, keKaabah), url: keUrl(p) },
    })
  }

  function perbaruiWaktu(sekarang: number) {
    if (waktuHidup) waktuDunia += sekarang - jamLalu
    jamLalu = sekarang
    // Matahari bergerak 0,25 derajat per menit; langit dihitung ulang tiap 15 detik dunia.
    if (Math.abs(waktuDunia - langitLalu) < 15_000) return
    langitLalu = waktuDunia
    const waktu = new Date(waktuDunia)
    cahaya.setWaktu(waktu)
    bahanLandmark.jam.value = jamMakkah(waktu) / 24
    renderer.toneMappingExposure = cahaya.eksposur
    bus.kirim({ jenis: 'waktu', waktu: waktuDunia })
    minta()
  }

  let lalu = performance.now()
  function putaran(sekarang: number) {
    if (hilang) return
    const selang = sekarang - lalu
    lalu = sekarang
    if (jeda) return
    const dt = Math.min(selang / 1000, 0.1)
    const ditekan = masukan.terapkan(dt)
    const bergerak = kendali.langkah(dt) || ditekan
    if (bergerak) kameraKotor = true
    perbaruiWaktu(sekarang)
    letakkanKamera()
    kirimKamera(sekarang)
    petak.perbarui(kamera, lebar, tinggi)
    const tertunda = petak.tertunda
    if (!siap) bus.kirim({ jenis: 'kemajuan', byte: petak.byteCache, petakTertunda: tertunda })

    // Setelah semua berhenti, beberapa frame terakhir tetap digambar supaya bayangan dan petak rapi.
    diam = bergerak || kotor ? 0 : diam + 1
    if (diam > 3) return
    kotor = false
    if (cahaya.perbaruiBayangan(kamera.position, pandang, diam > 0 || !siap)) diam = 0
    renderer.render(scene, kamera)
    digambar++
    msFrame += (selang - msFrame) * 0.1

    if (!siap && tertunda === 0 && petak.versi > 0) {
      siap = true
      const { drawCalls = 0, triangles } = renderer.info.render as { drawCalls?: number; triangles: number }
      bus.kirim({ jenis: 'siap', drawCall: drawCalls, segitiga: triangles })
      // Tanah baru diketahui sekarang, jadi kamera diletakkan ulang di atasnya.
      kendali.tolehkan(0, 0)
    }
    if (otomatis && siap && !opsi.harness && bergerak && penjaga.catat(selang, sekarang)) {
      const turunKe = lebihRendah(tingkat)
      if (turunKe) setKualitas(turunKe)
    }
  }
  renderer.setAnimationLoop(putaran)

  masukan.onSentuh = minta
  masukan.onKetuk = (x, y) => {
    const kotak = kanvas.getBoundingClientRect()
    const ndc = new Vector2(((x - kotak.left) / kotak.width) * 2 - 1, 1 - ((y - kotak.top) / kotak.height) * 2)
    sinar.near = 0
    sinar.far = 400
    sinar.setFromCamera(ndc, kamera)
    const [kena] = petak.sinar('terrain', sinar)
    if (kena && kendali.pose.mode === 'jalan') {
      const p = asal.toWorld(kena.point)
      kendali.jalanKe(p.x, p.z)
    }
  }

  const perintah = (p: PerintahEngine) => {
    minta()
    switch (p.jenis) {
      case 'jeda':
        jeda = true
        break
      case 'lanjut':
        jeda = false
        lalu = jamLalu = performance.now()
        break
      case 'pindah':
        kendali.pindahKe(p.pose, { seketika: p.seketika ?? false })
        break
      case 'mode':
        kendali.setMode(p.mode)
        break
      case 'orbit':
        Object.assign(kendali.orbit, { x: p.x, y: p.y, z: p.z, jarak: p.jarak, min: p.min ?? p.jarak * 0.2, maks: p.maks ?? p.jarak * 6 })
        kendali.setMode('orbit')
        break
      case 'waktu':
        waktuDunia = p.waktu
        waktuHidup = p.hidup
        jamLalu = performance.now()
        break
      case 'debu':
        cahaya.langit.setDebu(p.nilai)
        langitLalu = Number.NaN
        break
      case 'kualitas':
        otomatis = p.tingkat === 'otomatis'
        if (p.tingkat !== 'otomatis') setKualitas(p.tingkat)
        break
      case 'kurangiGerak':
        kendali.kurangiGerak = p.nilai
        break
      case 'gerak':
        masukan.layar = { maju: p.maju, samping: p.samping }
        break
      case 'jalanKe':
        kendali.jalanKe(p.x, p.z)
        break
    }
  }

  return {
    perintah,
    pada: (pendengar) => bus.pada(pendengar),
    keLayar(x, y, z) {
      const l = asal.toLocal(worldPosition(x, y, z))
      titikB.set(l.x, l.y, l.z)
      const jarak = titikB.distanceTo(kamera.position)
      titikB.project(kamera)
      // Kedalaman terbalik: di belakang kamera z melewati batas dekat.
      if (Math.abs(titikB.x) > 1.05 || Math.abs(titikB.y) > 1.05 || pandang.dot(titikA.set(l.x, l.y, l.z).sub(kamera.position)) <= 0) return undefined
      return { x: ((titikB.x + 1) / 2) * lebar, y: ((1 - titikB.y) / 2) * tinggi, jarak }
    },
    statistik(): Statistik {
      const r = renderer.info.render as { drawCalls?: number; triangles: number }
      return {
        frameDigambar: digambar,
        drawCall: r.drawCalls ?? 0,
        segitiga: r.triangles,
        geometri: renderer.info.memory.geometries,
        tekstur: renderer.info.memory.textures,
        petakTertunda: petak.tertunda,
        cacheMB: petak.byteCache / 1e6,
        tingkat,
        msFrame,
      }
    },
    dispose() {
      hilang = true
      renderer.setAnimationLoop(null)
      pengamat.disconnect()
      masukan.dispose()
      petak.dispose()
      cahaya.dispose()
      bahanTanah.dispose()
      bahanKota.dispose()
      bahanLandmark.dispose()
      ;(citra.image as ImageBitmap).close()
      citra.dispose()
      lampuKota?.dispose()
      derau.dispose()
      bus.kosongkan()
      renderer.dispose()
      kanvas.remove()
    },
  }
}
