import { type WorldPosition, worldPosition } from './frame.ts'

/**
 * Origin mengambang. GPU memakai float32, yang di jarak 20 km hanya teliti sekitar 2 mm.
 * Posisi yang dikirim ke GPU dihitung relatif terhadap origin di dekat kamera.
 */
export class FloatingOrigin {
  readonly #ambang: number
  #origin = worldPosition(0, 0, 0)

  constructor(ambangMeter = 2000) {
    this.#ambang = ambangMeter
  }

  get origin(): WorldPosition {
    return this.#origin
  }

  /** Mengembalikan true bila origin pindah. Pemanggil lalu menggeser akar dunia ke `-origin`. */
  update(kamera: WorldPosition): boolean {
    const { x, y, z } = this.toLocal(kamera)
    if (Math.hypot(x, y, z) <= this.#ambang) return false
    // Meter bulat selalu tepat di float32, jadi pergeseran tidak menambah galat.
    this.#origin = worldPosition(Math.round(kamera.x), Math.round(kamera.y), Math.round(kamera.z))
    return true
  }

  toLocal(p: WorldPosition): { x: number; y: number; z: number } {
    return { x: p.x - this.#origin.x, y: p.y - this.#origin.y, z: p.z - this.#origin.z }
  }

  toWorld(p: { x: number; y: number; z: number }): WorldPosition {
    return worldPosition(p.x + this.#origin.x, p.y + this.#origin.y, p.z + this.#origin.z)
  }
}
