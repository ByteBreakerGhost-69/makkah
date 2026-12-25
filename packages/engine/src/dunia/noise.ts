import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

const N = 256

/** Tekstur derau yang bisa disambung ke segala arah: R kasar, G sedang, B halus, A butiran. */
export function buatDerau(): DataTexture {
  let benih = 7
  const acak = () => {
    benih = (benih * 1_664_525 + 1_013_904_223) >>> 0
    return benih / 2 ** 32
  }
  const nilai = (sel: number) => {
    const kisi = Float32Array.from({ length: sel * sel }, acak)
    const g = N / sel
    return (x: number, y: number) => {
      const [fx, fy] = [x / g, y / g]
      const [i, j] = [Math.floor(fx), Math.floor(fy)]
      const [u, v] = [fx - i, fy - j].map((t) => t * t * (3 - 2 * t)) as [number, number]
      const k = (a: number, b: number) => kisi[(b % sel) * sel + (a % sel)]!
      const atas = k(i, j) + (k(i + 1, j) - k(i, j)) * u
      const bawah = k(i, j + 1) + (k(i + 1, j + 1) - k(i, j + 1)) * u
      return atas + (bawah - atas) * v
    }
  }
  const oktaf = (mulai: number, banyak: number) => {
    const lapis = Array.from({ length: banyak }, (_, i) => nilai(mulai * 2 ** i))
    return (x: number, y: number) => {
      let [h, a, total] = [0, 1, 0]
      for (const l of lapis) {
        h += l(x, y) * a
        total += a
        a *= 0.55
      }
      return h / total
    }
  }
  const saluran = [oktaf(4, 5), oktaf(8, 4), oktaf(32, 3), oktaf(128, 1)]
  const isi = new Uint8Array(N * N * 4)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      for (const [c, f] of saluran.entries()) isi[(y * N + x) * 4 + c] = Math.round(f(x, y) * 255)
    }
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
