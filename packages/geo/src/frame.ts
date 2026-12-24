declare const satuan: unique symbol

/** Angka biasa yang diberi merek satuan, supaya derajat dan meter tidak tertukar saat kompilasi. */
export type Degrees = number & { readonly [satuan]: 'derajat' }
export type WorldMeters = number & { readonly [satuan]: 'meter' }

export const degrees = (nilai: number) => nilai as Degrees
export const meters = (nilai: number) => nilai as WorldMeters

/** Posisi logis float64. x = timur, y = atas dari lantai Mataf, z = selatan. Titik asal di pusat Ka'bah. */
export interface WorldPosition {
  readonly x: WorldMeters
  readonly y: WorldMeters
  readonly z: WorldMeters
}

export const worldPosition = (x: number, y: number, z: number): WorldPosition => ({
  x: meters(x),
  y: meters(y),
  z: meters(z),
})

/** Jarak lurus tiga dimensi. */
export const distance = (a: WorldPosition, b: WorldPosition): WorldMeters =>
  meters(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z))

/** Arah mendatar dari a ke b: 0 = utara (-z), 90 = timur (+x), searah jarum jam, di bawah 360. */
export function bearing(a: WorldPosition, b: WorldPosition): Degrees {
  const sudut = (Math.atan2(b.x - a.x, a.z - b.z) * 180) / Math.PI
  return degrees((sudut + 360) % 360)
}
