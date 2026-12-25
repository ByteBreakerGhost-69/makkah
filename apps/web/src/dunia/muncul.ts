/** Titik muncul pertama: dari timur laut, dengan pintu Ka'bah, Maqam, dan menara jam di belakangnya. */
const PANDANG = [0, 7.4, 0] as const
/** Arah dari Ka'bah ke titik muncul, dalam (x, z). */
const ARAH = [0.62, -0.785] as const

/**
 * Di layar potret kamera mendekat, supaya Ka'bah mengisi kira-kira sepertiga tinggi layar (AC-25.2).
 */
export function titikMuncul(lebar: number, tinggi: number) {
  const potret = lebar < tinggi
  const jarak = potret ? 21 : 38
  return { mata: [ARAH[0] * jarak, 1.6, ARAH[1] * jarak] as const, pandang: potret ? ([0, 9.2, 0] as const) : PANDANG }
}
