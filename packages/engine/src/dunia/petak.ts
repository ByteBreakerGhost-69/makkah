import { Group, type Material, Mesh, type Object3D, type PerspectiveCamera } from 'three'
import { TilesRenderer } from '3d-tiles-renderer/three'
import { GLTFExtensionsPlugin } from '3d-tiles-renderer/three/plugins'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import type { Kualitas } from '../kualitas.ts'

export interface SumberPetak {
  readonly nama: string
  readonly url: string
  /** Satu bahan untuk semua, atau pencari bahan menurut nama di berkas GLB. */
  readonly bahan: Material | ((nama: string) => Material)
  readonly membayangi: boolean
  /** Petak halus menggantikan yang kasar, jadi yang kasar harus ada selama menunggu. */
  readonly berlubang: boolean
  /** Pengali galat layar: lebih dari 1 berarti petak halus diminta lebih lambat. */
  readonly longgar: number
}

const MB = 1024 * 1024

/** Semua tileset kota di balik satu antarmuka, dengan antrean dan cache bersama. */
export class Petak {
  readonly grup = new Group()
  readonly #daftar: { sumber: SumberPetak; tiles: TilesRenderer }[] = []
  /** Naik setiap kali isi yang tampil berubah. */
  versi = 0
  #galat = 0
  #jeda = 1000
  #cobaLagi: ReturnType<typeof setTimeout> | undefined
  readonly #rusak: { tiles: TilesRenderer; tile: object }[] = []
  onJaringan: (putus: boolean) => void = () => {}
  /** Menyiapkan shader sebuah petak sebelum ditampilkan, supaya tidak ada frame yang macet. */
  siapkanShader: (petak: Object3D) => Promise<void> = async () => {}
  onBerubah: () => void = () => {}
  onTampak: (nama: string, isi: Object3D, tampak: boolean) => void = () => {}

  constructor(sumber: SumberPetak[], kamera: PerspectiveCamera, kualitas: Kualitas) {
    this.grup.name = 'petak'
    for (const s of sumber) {
      const tiles = new TilesRenderer(s.url)
      tiles.registerPlugin(new GLTFExtensionsPlugin({ meshoptDecoder: MeshoptDecoder, autoDispose: true }))
      const utama = this.#daftar[0]?.tiles
      if (utama) {
        tiles.lruCache = utama.lruCache
        tiles.downloadQueue = utama.downloadQueue
        tiles.parseQueue = utama.parseQueue
      } else {
        tiles.downloadQueue.maxJobsPerOrigin = 8
        tiles.parseQueue.maxJobs = 8
      }
      // Tingkat kasar hanya dimuat bila petak halusnya mungkin terlambat dan meninggalkan lubang.
      tiles.loadAncestors = s.berlubang
      // 3D Tiles memakai z ke atas.
      tiles.group.rotation.x = -Math.PI / 2
      tiles.setCamera(kamera)
      tiles.registerPlugin({
        processTileModel: async (scene: Object3D) => {
          this.#siapkan(scene, s)
          await this.siapkanShader(scene)
        },
      })
      tiles.addEventListener('load-error', ({ tile }) => {
        if (tile) this.#rusak.push({ tiles, tile })
        this.#gagal()
      })
      tiles.addEventListener('tile-visibility-change', ({ scene, visible }) => {
        this.versi++
        if (scene) this.onTampak(s.nama, scene, visible)
        this.onBerubah()
      })
      this.grup.add(tiles.group)
      this.#daftar.push({ sumber: s, tiles })
    }
    this.setKualitas(kualitas)
    window.addEventListener('online', this.#daring)
  }

  setKualitas(k: Kualitas) {
    for (const { sumber, tiles } of this.#daftar) {
      tiles.errorTarget = k.galatPetak * sumber.longgar
      tiles.lruCache.maxBytesSize = k.cacheMB * MB
      tiles.lruCache.minBytesSize = k.cacheMB * 0.75 * MB
    }
  }

  #siapkan(scene: Object3D, s: SumberPetak) {
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const lama = o.material as Material
      o.material = typeof s.bahan === 'function' ? s.bahan(lama.name) : s.bahan
      lama.dispose()
      o.castShadow = s.membayangi
      o.receiveShadow = true
    })
    this.#galat = 0
    this.#jeda = 1000
    this.onJaringan(false)
    this.onBerubah()
  }

  #gagal() {
    this.#galat++
    this.onJaringan(true)
    if (this.#cobaLagi) return
    this.#cobaLagi = setTimeout(this.#ulangi, this.#jeda)
    this.#jeda = Math.min(this.#jeda * 2, 15_000)
  }

  readonly #ulangi = () => {
    clearTimeout(this.#cobaLagi)
    this.#cobaLagi = undefined
    // `resetFailedTiles` membiarkan petak gagal di cache, dan cache menolak petak yang sudah ada di
    // dalamnya. Tanpa dikeluarkan dulu, petak itu tidak pernah diminta lagi (3d-tiles-renderer 0.5.5).
    for (const { tiles, tile } of this.#rusak.splice(0)) tiles.lruCache.remove(tile)
    for (const { tiles } of this.#daftar) tiles.resetFailedTiles()
    this.onBerubah()
  }

  /** Dipanggil saat perangkat kembali daring, supaya tidak menunggu giliran coba berikutnya. */
  readonly #daring = () => {
    if (this.#galat > 0) this.#ulangi()
  }

  perbarui(kamera: PerspectiveCamera, lebar: number, tinggi: number) {
    for (const { tiles } of this.#daftar) {
      tiles.setResolution(kamera, lebar, tinggi)
      tiles.update()
    }
  }

  /** Jumlah petak yang masih diunduh atau diurai. Sebelum akar terbaca nilainya minimal satu. */
  get tertunda(): number {
    let n = 0
    for (const { tiles } of this.#daftar) {
      const { downloading = 0, parsing = 0, queued = 0 } = (tiles as unknown as { stats: Record<string, number> }).stats
      n += downloading + parsing + queued + (tiles.root ? 0 : 1)
    }
    return n
  }

  get galat() {
    return this.#galat
  }

  get byteCache() {
    return this.#daftar[0]?.tiles.lruCache.cachedBytes ?? 0
  }

  dispose() {
    clearTimeout(this.#cobaLagi)
    window.removeEventListener('online', this.#daring)
    for (const { tiles } of this.#daftar) tiles.dispose()
    this.grup.removeFromParent()
  }
}
