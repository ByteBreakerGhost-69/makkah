import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

const N = 256
/** [sel kisi pertama, banyak oktaf] untuk R kasar, G sedang, B halus, A butiran. */
const SALURAN = [
  [4, 5],
  [8, 4],
  [32, 3],
  [128, 1],
] as const

/** Tekstur derau yang bisa disambung ke segala arah. Selalu sama karena benihnya tetap. */
export function buatDerau(): DataTexture {
  let benih = 7
  const acak = () => {
    benih = (Math.imul(benih, 1_664_525) + 1_013_904_223) >>> 0
    return benih / 2 ** 32
  }
  const isi = new Uint8Array(N * N * 4)
  const jumlah = new Float32Array(N * N)
  for (const [c, [mulai, banyak]] of SALURAN.entries()) {
    jumlah.fill(0)
    let total = 0
    for (let o = 0, kuat = 1; o < banyak; o++, kuat *= 0.55) {
      const sel = mulai * 2 ** o
      const g = N / sel
      const kisi = new Float32Array(sel * sel)
      for (let i = 0; i < kisi.length; i++) kisi[i] = acak()
      total += kuat
      for (let y = 0; y < N; y++) {
        const fy = y / g
        const j = Math.floor(fy)
        const v = (fy - j) ** 2 * (3 - 2 * (fy - j))
        const [a, b] = [(j % sel) * sel, ((j + 1) % sel) * sel]
        for (let x = 0; x < N; x++) {
          const fx = x / g
          const i = Math.floor(fx)
          const u = (fx - i) * (fx - i) * (3 - 2 * (fx - i))
          const k = (i + 1) % sel
          const atas = kisi[a + i]! + (kisi[a + k]! - kisi[a + i]!) * u
          const bawah = kisi[b + i]! + (kisi[b + k]! - kisi[b + i]!) * u
          jumlah[y * N + x]! += (atas + (bawah - atas) * v) * kuat
        }
      }
    }
    for (let i = 0; i < jumlah.length; i++) isi[i * 4 + c] = Math.round((jumlah[i]! / total) * 255)
  }
  const t = new DataTexture(isi, N, N, RGBAFormat)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
