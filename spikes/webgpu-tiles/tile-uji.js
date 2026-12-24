// Tileset uji 3D Tiles 1.1: quadtree 5 tingkat, 341 tile, isi GLB bertekstur. Dibuat saat diminta.
import { deflateSync, crc32 } from 'node:zlib'

const SISI = 2560
const TINGKAT_AKHIR = 4
const KOTAK_PER_TILE = 200
const TINGGI_MAKS = 60

const sisi = (l) => SISI / 2 ** l
const pusat = (l, i) => -SISI / 2 + (i + 0.5) * sisi(l)

function simpul(l, x, y) {
  const s = sisi(l)
  const geser = l === 0 ? [0, 0] : [pusat(l, x) - pusat(l - 1, x >> 1), pusat(l, y) - pusat(l - 1, y >> 1)]
  return {
    transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...geser, 0, 1],
    boundingVolume: { box: [0, 0, TINGGI_MAKS / 2, s / 2, 0, 0, 0, s / 2, 0, 0, 0, TINGGI_MAKS / 2] },
    geometricError: l === TINGKAT_AKHIR ? 0 : s / 16,
    refine: 'REPLACE',
    content: { uri: `${l}-${x}-${y}.glb` },
    ...(l < TINGKAT_AKHIR && {
      children: [0, 1, 2, 3].map((k) => simpul(l + 1, x * 2 + (k & 1), y * 2 + (k >> 1))),
    }),
  }
}

export const tileset = () => ({
  asset: { version: '1.1' },
  geometricError: SISI,
  root: simpul(0, 0, 0),
})

/** Pembangkit acak berbenih (mulberry32) supaya kedua renderer melihat tile yang sama. */
function acak(benih) {
  let a = benih
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

const potong = (jenis, isi) => {
  const badan = Buffer.concat([Buffer.from(jenis), isi])
  const [panjang, crc] = [Buffer.alloc(4), Buffer.alloc(4)]
  panjang.writeUInt32BE(isi.length)
  crc.writeUInt32BE(crc32(badan))
  return Buffer.concat([panjang, badan, crc])
}

function png(n, warna) {
  const baris = Buffer.alloc(n * (1 + n * 3))
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const terang = (x >> 3) % 2 === 0 && (y >> 3) % 2 === 0 ? 0.6 : 1
      for (let c = 0; c < 3; c++) baris[y * (1 + n * 3) + 1 + x * 3 + c] = warna[c] * terang
    }
  }
  const kepala = Buffer.alloc(13)
  kepala.writeUInt32BE(n, 0)
  kepala.writeUInt32BE(n, 4)
  kepala.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    potong('IHDR', kepala),
    potong('IDAT', deflateSync(baris)),
    potong('IEND', Buffer.alloc(0)),
  ])
}

const MUKA = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
]

export function glb(l, x, y) {
  const r = acak(l * 1e6 + x * 1e3 + y)
  const s = sisi(l)
  const [posisi, normal, uv, indeks] = [[], [], [], []]
  const batas = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }
  for (let k = 0; k < KOTAK_PER_TILE; k++) {
    const setengah = [s * (0.01 + r() * 0.02), (4 + r() * (TINGGI_MAKS - 8)) / 2, s * (0.01 + r() * 0.02)]
    const tengah = [(r() - 0.5) * s * 0.92, setengah[1], (r() - 0.5) * s * 0.92]
    for (const [n, a, b] of MUKA) {
      const awal = posisi.length / 3
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        for (let c = 0; c < 3; c++) {
          const nilai = Math.fround(tengah[c] + setengah[c] * (n[c] + a[c] * p + b[c] * q))
          posisi.push(nilai)
          batas.min[c] = Math.min(batas.min[c], nilai)
          batas.max[c] = Math.max(batas.max[c], nilai)
        }
        normal.push(...n)
        uv.push((p + 1) * 2, (q + 1) * 2)
      }
      indeks.push(awal, awal + 1, awal + 2, awal, awal + 2, awal + 3)
    }
  }
  const gambar = png(64, [120 + r() * 120, 110 + r() * 100, 90 + r() * 90])
  const bagian = [new Float32Array(posisi), new Float32Array(normal), new Float32Array(uv), new Uint16Array(indeks), gambar]
  let letak = 0
  const bufferViews = []
  const isi = bagian.map((b) => {
    const data = Buffer.from(b.buffer, b.byteOffset, b.byteLength)
    bufferViews.push({ buffer: 0, byteOffset: letak, byteLength: data.length })
    const ganjal = Buffer.alloc((4 - (data.length % 4)) % 4)
    letak += data.length + ganjal.length
    return Buffer.concat([data, ganjal])
  })
  const jumlah = posisi.length / 3
  const json = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.8 } }],
    textures: [{ source: 0, sampler: 0 }],
    samplers: [{ magFilter: 9729, minFilter: 9987 }],
    images: [{ bufferView: 4, mimeType: 'image/png' }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: jumlah, type: 'VEC3', ...batas },
      { bufferView: 1, componentType: 5126, count: jumlah, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: jumlah, type: 'VEC2' },
      { bufferView: 3, componentType: 5123, count: indeks.length, type: 'SCALAR' },
    ],
    bufferViews,
    buffers: [{ byteLength: letak }],
  }
  const teks = Buffer.from(JSON.stringify(json))
  const jsonRata = Buffer.concat([teks, Buffer.alloc((4 - (teks.length % 4)) % 4, 0x20)])
  const kepala = Buffer.alloc(20)
  kepala.write('glTF', 0)
  kepala.writeUInt32LE(2, 4)
  kepala.writeUInt32LE(28 + jsonRata.length + letak, 8)
  kepala.writeUInt32LE(jsonRata.length, 12)
  kepala.write('JSON', 16)
  const kepalaBin = Buffer.alloc(8)
  kepalaBin.writeUInt32LE(letak, 0)
  kepalaBin.write('BIN\0', 4)
  return Buffer.concat([kepala, jsonRata, kepalaBin, ...isi])
}
