import {
  ACESFilmicToneMapping,
  Group,
  ImageBitmapLoader,
  LinearFilter,
  LinearMipmapLinearFilter,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { FloatingOrigin, jamMakkah, waktuSalat, worldPosition } from '@makkah/geo'
import type { EngineBridge, EventEngine, PerintahEngine, Statistik } from './bridge.ts'
import { Bus } from './bus.ts'
import { terhalangKaabah } from './dunia/kaabah.ts'
import { Pencahayaan } from './cahaya/pencahayaan.ts'
import { BahanLandmark } from './dunia/bahan-landmark.ts'
import { buatBahanJalan } from './dunia/bahan-jalan.ts'
import { buatBahanKota } from './dunia/bahan-kota.ts'
import { buatBahanTanah, SeragamDunia } from './dunia/bahan-tanah.ts'
import { buatDerau } from './dunia/noise.ts'
import { Halangan, Rintangan } from './dunia/halangan.ts'
import { panaskan } from './dunia/pemanas.ts'
import { Petak, type SumberPetak } from './dunia/petak.ts'
import { Tanah } from './dunia/tanah.ts'
import { Kendali, type Medan } from './kamera/kendali.ts'
import { keUrl, type Pose, putar, selisihArah, TINGGI_MATA } from './kamera/pose.ts'
import { Jamaah, type Kerumunan } from './jamaah/jamaah.ts'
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
  readonly jamaah?: Kerumunan
}

interface Rilis {
  terrain: string
  kota: string
  landmark: string
  jalan?: string
  jamaah?: string
  citra2k: string
  citra4k: string
  lampu?: string
  halangan: string
}

const FOV = 60
/** Layar potret tetap mendapat sudut pandang mendatar yang cukup. */
const FOV_DATAR_MIN = 50
const DEKAT = 0.1
const JAUH = 60_000
const ANGGARAN_MS = 38
const rad = Math.PI / 180
/** Atap masjid dan bangunannya berada di dalam jari-jari ini. */
const HARAM_M = 1200
/** Turunan mendadak yang tidak dilangkahi pejalan. */
const TURUN_M = 1
/** Jari-jari badan pejalan. */
const BADAN = 0.28

/** Tekstur satu piksel supaya shader bisa dikompilasi sebelum gambarnya selesai diunduh. */
function teksturKosong(): Texture {
  const kanvas = new OffscreenCanvas(2, 2)
  kanvas.getContext('2d')!.fillRect(0, 0, 2, 2)
  const t = new Texture(kanvas.transferToImageBitmap())
  t.colorSpace = SRGBColorSpace
  t.flipY = false
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

async function isiTekstur(t: Texture, url: string) {
  const pemuat = new ImageBitmapLoader()
  pemuat.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const gambar = await pemuat.loadAsync(url)
  // Ukurannya berganti, jadi tekstur GPU yang lama harus dibuang dulu.
  t.dispose()
  ;(t.image as ImageBitmap).close()
  t.image = gambar
  t.needsUpdate = true
}

/** Saf mulai dirapikan sepuluh menit setelah masuk waktu dan salat berlangsung kira-kira dua belas menit. */
function saatSaf(waktu: Date): boolean {
  const w = waktuSalat(waktu)
  return (['subuh', 'zuhur', 'asar', 'magrib', 'isya'] as const).some((n) => {
    const menit = (waktu.getTime() - w[n].getTime()) / 60_000
    return menit >= 10 && menit < 22
  })
}

/** Melempar galat bila perangkat tidak punya WebGPU maupun WebGL 2. */
export async function buatEngine(wadah: HTMLElement, opsi: OpsiEngine): Promise<EngineBridge> {
  const bus = new Bus<EventEngine>()
  const janjiRilis = fetch(`${opsi.dunia}rilis.json`).then((r) => {
    if (!r.ok) throw new Error(`rilis.json: HTTP ${r.status}`)
    return r.json() as Promise<Rilis>
  })

  let tingkat: TingkatKualitas = opsi.tingkat ?? 'sedang'
  let otomatis = opsi.tingkat === undefined
  let hilang = false
  let kualitas = KUALITAS[tingkat]

  const renderer = new WebGPURenderer({
    antialias: kualitas.msaa,
    reversedDepthBuffer: true,
    forceWebGL: opsi.paksaWebGL ?? false,
  })
  const [rilis] = await Promise.all([janjiRilis, renderer.init()])
  performance.mark('makkah:renderer')
  renderer.toneMapping = ACESFilmicToneMapping
  const laporHilang = () => {
    if (hilang) return
    hilang = true
    bus.kirim({ jenis: 'hilang' })
  }
  renderer.onDeviceLost = laporHilang
  // three mengabaikan perangkat yang hilang karena `destroy`, jadi janjinya didengar langsung.
  void (renderer.backend as { device?: GPUDevice }).device?.lost.then(laporHilang)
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
  const citra = teksturKosong()
  const janjiCitra = isiTekstur(citra, opsi.dunia + rilis.citra2k)
  const lampuKota = rilis.lampu ? teksturKosong() : null
  const janjiLampu = lampuKota && rilis.lampu ? isiTekstur(lampuKota, opsi.dunia + rilis.lampu) : undefined
  const bahanTanah = buatBahanTanah(seragam, citra, lampuKota, derau, cahaya.lampu)
  const bahanKota = buatBahanKota(seragam, lampuKota, derau, cahaya.lampu)
  const bahanJalan = buatBahanJalan(seragam, lampuKota, derau, cahaya.lampu)
  const bahanLandmark = new BahanLandmark(seragam, cahaya.langit, derau, cahaya.lampu, cahaya.pantulLantai)
  const janjiHalangan = Halangan.muat(opsi.dunia + rilis.halangan)
  const sumber: SumberPetak[] = [
    { nama: 'terrain', url: opsi.dunia + rilis.terrain, bahan: bahanTanah, membayangi: true, berlubang: true, longgar: 0.7 },
    { nama: 'kota', url: opsi.dunia + rilis.kota, bahan: bahanKota, membayangi: true, berlubang: false, longgar: 1 },
    { nama: 'landmark', url: opsi.dunia + rilis.landmark, bahan: (nama) => bahanLandmark.ambil(nama), membayangi: true, berlubang: false, longgar: 1 },
  ]
  if (rilis.jalan) sumber.push({ nama: 'jalan', url: opsi.dunia + rilis.jalan, bahan: bahanJalan, membayangi: false, berlubang: false, longgar: 1 })
  const pemanasan = panaskan(renderer, scene, kamera, sumber).catch((galat: unknown) => console.warn('pemanasan shader', galat))

  const petak = new Petak(sumber, kamera, kualitas)
  dunia.add(petak.grup)
  const jamaah = new Jamaah(bahanLandmark, cahaya.sekitar)
  dunia.add(jamaah.grup)
  const [halangan] = await Promise.all([janjiHalangan, pemanasan, janjiCitra, janjiLampu])
  performance.mark('makkah:hangat')

  const rintangan = new Rintangan(halangan, rilis as unknown as Record<string, string>, opsi.dunia)
  const tanah = new Tanah(() => asal.origin)
  /** Marmer pelataran, Mataf, dan aula. Terrain di bawahnya sengaja lebih rendah. */
  const marmer = new Tanah(() => asal.origin, (mesh) => (mesh.material as { name: string }).name.startsWith('lantai'))
  petak.onTampak = (nama, isi, tampak) => {
    if (nama === 'terrain') tanah.atur(isi, tampak)
    else if (nama === 'landmark') marmer.atur(isi, tampak)
  }
  const medan: Medan = {
    lantai(x, z, dari) {
      // Atap masjid juga berubin, jadi di sekitar Haram hanya lantai setinggi pelataran yang dihitung.
      const batas = Math.hypot(x, z) < HARAM_M ? Math.min(dari + 0.6, 2) : dari + 0.6
      const [ubin, bumi] = [marmer.tinggi(x, z, batas), tanah.tinggi(x, z)]
      return ubin !== undefined && bumi !== undefined ? Math.max(ubin, bumi) : (ubin ?? bumi)
    },
    geser(ax, az, bx, bz, kaki) {
      const p = rintangan.geser(ax, az, bx, bz, BADAN)
      const curam = (x: number, z: number) => kaki - (medan.lantai(x, z, kaki) ?? kaki) > TURUN_M
      if (!curam(p.x, p.z)) return p
      // Tepi dek atau tebing: menyusuri sisinya, tidak jatuh.
      if (!curam(p.x, az)) return { x: p.x, z: az }
      if (!curam(ax, p.z)) return { x: ax, z: p.z }
      return { x: ax, z: az }
    },
  }
  const kendali = new Kendali(medan, opsi.pose)
  kendali.kurangiGerak = opsi.kurangiGerak ?? false
  const masukan = new PendengarMasukan(kanvas, kendali)

  let [lebar, tinggi] = [1, 1]
  let kotor = true
  let jeda = false
  let siap = false
  let digambar = 0
  let msFrame = 0
  let waktuDunia = opsi.waktu
  let waktuHidup = false
  let jamLalu = performance.now()
  let langitLalu = Number.NaN
  let kameraLalu = 0
  let kameraKotor = true
  let diam = 0
  let kerumunan: Kerumunan = opsi.jamaah ?? 'lengang'
  let sedangSaf = false
  let jamaahKotor = true
  const penjaga = new PenjagaFrame(ANGGARAN_MS)
  const minta = () => {
    kotor = true
  }
  petak.onBerubah = () => {
    kotor = true
    cahaya.tandaiBayanganUsang()
  }
  petak.siapkanShader = async (isi) => {
    if (hilang) return
    await renderer.compileAsync(isi, kamera, scene)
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
    for (const b of [bahanTanah, bahanKota, bahanJalan, ...bahanLandmark.semua]) b.needsUpdate = true
    jamaahKotor = true
    terapkanUkuran()
    bus.kirim({ jenis: 'kualitas', tingkat, otomatis })
  }

  const [pandang, titikA, titikB] = [new Vector3(), new Vector3(), new Vector3()]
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
    if (p.mode === 'jalan') rintangan.dekati(p.x, p.z)
    const keKaabah = putar((Math.atan2(-p.x, p.z) * 180) / Math.PI)
    bus.kirim({
      jenis: 'kamera',
      keadaan: { pose: { ...p }, jarakKaabah: Math.hypot(p.x, p.z), arahKaabah: selisihArah(p.arah, keKaabah), url: keUrl(p) },
    })
  }

  /** Tawaf berhenti selama salat berjamaah; di luar itu Mataf terus bergerak. */
  function perbaruiJamaah(sekarang: number): boolean {
    if (!jamaah.siap) return false
    if (jamaahKotor) {
      jamaahKotor = false
      jamaah.atur(kerumunan === 'kosong' ? 0 : kualitas.jamaah[kerumunan === 'ramai' || sedangSaf ? 1 : 0], sedangSaf)
      minta()
    }
    const tegak = Math.tan((kamera.fov * rad) / 2)
    const cosTepi = 1 / Math.hypot(1, tegak * 1.15, tegak * kamera.aspect * 1.08)
    const beku = opsi.harness === true || kendali.kurangiGerak
    return jamaah.perbarui(beku ? 0 : sekarang / 1000, kendali.pose, pandang, cosTepi, cahaya.arahUtama, cahaya.tinggiMatahari > 1.5) && !beku
  }

  function perbaruiWaktu(sekarang: number) {
    if (waktuHidup) waktuDunia += sekarang - jamLalu
    jamLalu = sekarang
    // Matahari bergerak 0,25 derajat per menit; langit dihitung ulang tiap 15 detik dunia.
    if (Math.abs(waktuDunia - langitLalu) < 15_000) return
    langitLalu = waktuDunia
    const waktu = new Date(waktuDunia)
    const saf = saatSaf(waktu)
    if (saf !== sedangSaf) {
      sedangSaf = saf
      jamaahKotor = true
    }
    cahaya.setWaktu(waktu)
    bahanLandmark.jam.value = jamMakkah(waktu) / 24
    renderer.toneMappingExposure = cahaya.eksposur
    bus.kirim({ jenis: 'waktu', waktu: waktuDunia })
    minta()
  }

  let lalu = performance.now()
  let gambarLalu = 0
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

    const hidup = perbaruiJamaah(sekarang)
    // Setelah semua berhenti, beberapa frame terakhir tetap digambar supaya bayangan dan petak rapi.
    diam = bergerak || kotor ? 0 : diam + 1
    // Bila hanya jamaah yang bergerak, 30 frame per detik sudah halus dan jauh lebih hemat baterai.
    if (diam > 3 && !(hidup && sekarang - gambarLalu > 30)) return
    gambarLalu = sekarang
    kotor = false
    if (cahaya.perbaruiBayangan(kamera.position, pandang, kendali.pose.mode === 'jalan' ? 1.6 : kendali.tinggiDiAtasTanah, diam > 0 || !siap)) diam = 0
    renderer.render(scene, kamera)
    digambar++
    msFrame += (selang - msFrame) * 0.1

    if (!siap && tertunda === 0 && petak.versi > 0) {
      siap = true
      performance.mark('makkah:siap')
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

  // Bukan bagian dari muatan awal: Mataf sudah bisa dilihat sebelum jamaahnya datang.
  let jamaahDimuat = rilis.jamaah === undefined
  if (rilis.jamaah) {
    jamaah
      .muat(opsi.dunia + rilis.jamaah)
      .catch((galat: unknown) => console.warn('jamaah', galat))
      .finally(() => {
        jamaahDimuat = true
        minta()
      })
  }

  masukan.onSentuh = minta
  masukan.onKetuk = (x, y) => {
    if (kendali.pose.mode !== 'jalan') return
    const kotak = kanvas.getBoundingClientRect()
    titikA.set(((x - kotak.left) / kotak.width) * 2 - 1, 1 - ((y - kotak.top) / kotak.height) * 2, 0.5).unproject(kamera).sub(kamera.position).normalize()
    // Menyusuri sinar sampai menyentuh lantai atau terhalang dinding.
    const p = kendali.pose
    const kaki = p.y - TINGGI_MATA
    for (let j = 0.8; j < 160; j += j < 12 ? 0.2 : 0.5) {
      const [tx, ty, tz] = [p.x + titikA.x * j, p.y + titikA.y * j, p.z + titikA.z * j]
      const lantai = medan.lantai(tx, tz, kaki)
      const terhalang = rintangan.terisi(tx, tz) && ty < kaki + 2.4
      if (!terhalang && (lantai === undefined || ty > lantai)) continue
      const k = Math.max(0, j - (terhalang ? 0.6 : 0))
      kendali.jalanKe(p.x + titikA.x * k, p.z + titikA.z * k)
      return
    }
  }

  function lepasGpu() {
    const { device, gl } = renderer.backend as { device?: GPUDevice; gl?: WebGL2RenderingContext }
    if (device) device.destroy()
    else gl?.getExtension('WEBGL_lose_context')?.loseContext()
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
      case 'jamaah':
        kerumunan = p.ramai
        jamaahKotor = true
        break
      case 'jalanKe':
        kendali.jalanKe(p.x, p.z)
        break
      case 'ujiHilang':
        if (opsi.harness) lepasGpu()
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
      if (terhalangKaabah(kendali.pose, { x, y, z })) return undefined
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
        petakTertunda: petak.tertunda + (jamaahDimuat ? 0 : 1),
        jamaah: jamaah.jumlah,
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
      jamaah.dispose()
      cahaya.dispose()
      bahanTanah.dispose()
      bahanKota.dispose()
      bahanJalan.dispose()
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
