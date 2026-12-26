import tapak from '../../../../data/kaaba-tapak.json' with { type: 'json' }
import ukuran from '../../../../data/ukuran.json' with { type: 'json' }

const TINGGI = ukuran.ukuran.find((u) => u.id === 'kaaba.tinggi')?.nilai as number
/** Arah sisi pintu dari utara, diukur dari tapak OSM. Sama dengan pipeline/landmarks/denah.py. */
const ARAH = (326.3 * Math.PI) / 180

type Titik = { x: number; y: number; z: number }

/** Sudut tapak di koordinat dunia (x, z), urut Hajar Aswad, Iraqi, Syami, Yamani. */
export const SUDUT = (['hajar_aswad', 'iraqi', 'syami', 'yamani'] as const).map((n) => {
  const { u, v } = tapak.sudut[n]
  const [vx, vy] = [Math.sin(ARAH), Math.cos(ARAH)]
  return { x: u * vy + v * vx, z: -(u * -vx + v * vy) }
})

/** Garis pandang dari a ke b menembus badan Ka'bah. Titik yang menempel di dindingnya tetap terlihat. */
export function terhalangKaabah(a: Titik, b: Titik): boolean {
  let [masuk, keluar] = [0, 1]
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z]
  const potong = (jarakA: number, laju: number) => {
    // Bidang dengan sisi dalam bernilai negatif.
    if (Math.abs(laju) < 1e-9) return jarakA < 0
    const t = -jarakA / laju
    if (laju < 0) masuk = Math.max(masuk, t)
    else keluar = Math.min(keluar, t)
    return true
  }
  for (const [i, p] of SUDUT.entries()) {
    const q = SUDUT[(i + 1) % 4]!
    const panjang = Math.hypot(q.x - p.x, q.z - p.z)
    // Urutannya berlawanan jarum jam dilihat dari atas, jadi normal keluar di (x, z) adalah (-ez, ex).
    const [nx, nz] = [-(q.z - p.z) / panjang, (q.x - p.x) / panjang]
    if (!potong((a.x - p.x) * nx + (a.z - p.z) * nz, dx * nx + dz * nz)) return false
  }
  if (!potong(a.y - TINGGI, dy)) return false
  return (keluar - masuk) * Math.hypot(dx, dy, dz) > 0.6 && masuk < 0.985
}
