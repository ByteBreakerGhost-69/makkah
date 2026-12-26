/** Peta satu bit: sel yang terisi dinding, tiang, atau pagar setinggi badan. Dibuat pipeline/landmarks/halangan.py. */
export class Halangan {
  readonly #bit: Uint8Array
  readonly #n: number
  readonly #sel: number
  readonly #x0: number
  readonly #z0: number

  constructor(isi: ArrayBuffer) {
    const kepala = new DataView(isi)
    if (kepala.getUint32(0, true) !== 0x474c_4148) throw new Error('berkas halangan tidak dikenal')
    this.#n = kepala.getUint32(4, true)
    this.#sel = kepala.getFloat32(8, true)
    this.#x0 = kepala.getFloat32(12, true)
    this.#z0 = kepala.getFloat32(16, true)
    this.#bit = new Uint8Array(isi, 20)
  }

  static async muat(url: string): Promise<Halangan> {
    const r = await fetch(url)
    if (!r.ok || !r.body) throw new Error(`${url}: HTTP ${r.status}`)
    return new Halangan(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  }

  terisi(x: number, z: number): boolean {
    const k = Math.floor((x - this.#x0) / this.#sel)
    const b = Math.floor((z - this.#z0) / this.#sel)
    if (k < 0 || b < 0 || k >= this.#n || b >= this.#n) return false
    const i = b * this.#n + k
    return ((this.#bit[i >> 3]! >> (i & 7)) & 1) === 1
  }

  /** Badan berjari-jari r menyentuh halangan. */
  bentur(x: number, z: number, r: number): boolean {
    if (this.terisi(x, z)) return true
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI
      if (this.terisi(x + Math.cos(a) * r, z + Math.sin(a) * r)) return true
    }
    return false
  }

  /** Bergerak dari a ke b dalam langkah pendek. Bila terhalang, menyusuri dinding ke arah yang masih kosong. */
  geser(ax: number, az: number, bx: number, bz: number, r: number): { x: number; z: number } {
    let [x, z] = [ax, az]
    // Muncul di dalam dinding, misalnya dari tautan: biarkan keluar ke arah mana pun.
    if (this.bentur(x, z, r)) return this.keluar(bx, bz, r)
    const [dx, dz] = [bx - ax, bz - az]
    const banyak = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (this.#sel * 0.75)))
    const [sx, sz] = [dx / banyak, dz / banyak]
    for (let i = 0; i < banyak; i++) {
      if (!this.bentur(x + sx, z + sz, r)) {
        x += sx
        z += sz
        continue
      }
      // Mencoba arah yang makin menyamping; langkahnya memendek sesuai proyeksinya.
      let bebas = false
      for (const sudut of [0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) {
        const [c, s] = [Math.cos(sudut), Math.sin(sudut)]
        const [tx, tz] = [(sx * c - sz * s) * c, (sx * s + sz * c) * c]
        if (this.bentur(x + tx, z + tz, r)) continue
        x += tx
        z += tz
        bebas = true
        break
      }
      if (!bebas) break
    }
    return { x, z }
  }

  /** Titik bebas terdekat, dicari melingkar sampai 30 m. */
  keluar(x: number, z: number, r: number): { x: number; z: number } {
    if (!this.bentur(x, z, r)) return { x, z }
    for (let jari = this.#sel; jari < 30; jari += this.#sel) {
      const n = Math.max(8, Math.ceil((2 * Math.PI * jari) / this.#sel))
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI
        const [tx, tz] = [x + Math.cos(a) * jari, z + Math.sin(a) * jari]
        if (!this.bentur(tx, tz, r)) return { x: tx, z: tz }
      }
    }
    return { x, z }
  }
}
