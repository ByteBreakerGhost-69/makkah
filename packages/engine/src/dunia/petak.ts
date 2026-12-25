import { Group, type Material, Mesh, type Object3D, type PerspectiveCamera, type Raycaster } from 'three'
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
  onJaringan: (putus: boolean) => void = () => {}
  onBerubah: () => void = () => {}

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
        tiles.parseQueue.maxJobs = 2
      }
      // 3D Tiles memakai z ke atas.
      tiles.group.rotation.x = -Math.PI / 2
      tiles.setCamera(kamera)
      tiles.addEventListener('load-model', ({ scene }) => this.#siapkan(scene, s))
      tiles.addEventListener('load-error', () => this.#gagal())
      tiles.addEventListener('tile-visibility-change', () => {
        this.versi++
        this.onBerubah()
      })
      this.grup.add(tiles.group)
      this.#daftar.push({ sumber: s, tiles })
    }
    this.setKualitas(kualitas)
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
    this.#cobaLagi = setTimeout(() => {
      this.#cobaLagi = undefined
      this.#jeda = Math.min(this.#jeda * 2, 30_000)
      for (const { tiles } of this.#daftar) tiles.resetFailedTiles()
      this.onBerubah()
    }, this.#jeda)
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

  /** Grup satu tileset, misalnya untuk mencari tinggi tanah. */
  grupDari(nama: string): Object3D | undefined {
    return this.#daftar.find((d) => d.sumber.nama === nama)?.tiles.group
  }

  sinar(nama: string, sinar: Raycaster) {
    const g = this.grupDari(nama)
    return g ? sinar.intersectObject(g, true) : []
  }

  dispose() {
    clearTimeout(this.#cobaLagi)
    for (const { tiles } of this.#daftar) tiles.dispose()
    this.grup.removeFromParent()
  }
}
