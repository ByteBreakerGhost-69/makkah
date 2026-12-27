// Mengukur ulang dunia dari berkas jadi, bukan dari data antara (PRD-12). Pakai: node scripts/qa-akurasi.ts
// Hasilnya docs/qa/akurasi.json, yang juga dibaca halaman /akurasi.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import kerangka from '../data/kerangka.json' with { type: 'json' }
import { SUDUT } from '../packages/engine/src/dunia/kaabah.ts'
import { degrees, distance, lonLatToWorld } from '../packages/geo/src/index.ts'
import { infoUkuran, TINGKAT, ukuran } from '../packages/shared/src/ukuran.ts'
import { type Bagian, bacaGlb, type Titik } from './glb.ts'

export interface Pengukuran {
  id: string
  nama: string
  tingkat: 'A' | 'B' | 'C'
  registri: number
  terukur: number
  toleransi: number
  lulus: boolean
}

const akar = resolve(import.meta.dirname, '..')
const acuan = JSON.parse(readFileSync(join(akar, 'data/titik-acuan.geojson'), 'utf8')) as {
  features: { properties: { id: string; nama: string }; geometry: { coordinates: number[] } }[]
}

/** A: yang lebih besar dari 1% atau 5 cm. B: 1,5 m. C tidak diuji, hanya dilaporkan. */
export function nilai(id: string, nama: string, terukur: number): Pengukuran {
  const u = infoUkuran(id)
  const registri = ukuran(id)
  const tingkat = TINGKAT[u.status]
  const toleransi = tingkat === 'A' ? Math.max(0.05, registri * 0.01) : 1.5
  return { id, nama, tingkat, registri, terukur: Math.round(terukur * 1000) / 1000, toleransi, lulus: tingkat === 'C' || Math.abs(terukur - registri) <= toleransi }
}

const datar = (a: Titik, b: Titik) => Math.hypot(a[0] - b[0], a[2] - b[2])
const semua = (b: Bagian[], bahan?: string) => b.filter((v) => !bahan || v.bahan === bahan).flatMap((v) => v.titik)
const tertinggi = (t: Titik[]) => t.reduce((m, p) => Math.max(m, p[1]), -Infinity)

/** Titik yang paling dekat dengan sudut tapak, di pinggir atas syadzarwan. */
function sudutKaabah(kaaba: Bagian[]): Titik[] {
  const tinggi = ukuran('kaaba.syadzarwan_tinggi')
  const calon = semua(kaaba, 'marmer').filter((p) => Math.abs(p[1] - tinggi) < 0.004 && Math.hypot(p[0], p[2]) < 9)
  return SUDUT.map((s) => calon.reduce((a, b) => (Math.hypot(b[0] - s.x, b[2] - s.z) < Math.hypot(a[0] - s.x, a[2] - s.z) ? b : a)))
}

function ukurKaabah(b: Bagian[]): Pengukuran[] {
  const s = sudutKaabah(b)
  const pintu = semua(b, 'pintu')
  const arah = [s[1]![0] - s[0]![0], s[1]![2] - s[0]![2]].map((v) => v / datar(s[0]!, s[1]!)) as [number, number]
  const sepanjang = pintu.map((p) => (p[0] - s[0]![0]) * arah[0] + (p[2] - s[0]![2]) * arah[1])
  const [bawah, atas] = [Math.min(...pintu.map((p) => p[1])), tertinggi(pintu)]
  // Panel digambar 3 cm di dalam daun pintu, dan daun 1,5 cm di dalam bukaan.
  const [tepiTegak, tepiDatar] = [0.03, 0.045]
  const hajar = semua(b, 'batu-hajar')
  return [
    nilai('kaaba.sisi_hajar_aswad_iraqi', "Ka'bah, sisi pintu", datar(s[0]!, s[1]!)),
    nilai('kaaba.sisi_iraqi_syami', "Ka'bah, sisi Hijr", datar(s[1]!, s[2]!)),
    nilai('kaaba.sisi_syami_yamani', "Ka'bah, sisi barat daya", datar(s[2]!, s[3]!)),
    nilai('kaaba.sisi_yamani_hajar_aswad', "Ka'bah, sisi tenggara", datar(s[3]!, s[0]!)),
    nilai('kaaba.tinggi', "Ka'bah, tinggi", tertinggi(semua(b, 'kiswah'))),
    nilai('kaaba.pintu_tinggi', 'Pintu, tinggi', atas - bawah + 2 * tepiTegak),
    nilai('kaaba.pintu_lebar', 'Pintu, lebar', Math.max(...sepanjang) - Math.min(...sepanjang) + 2 * tepiDatar),
    nilai('kaaba.lantai_dalam_di_atas_mataf', 'Pintu, ambang', bawah - tepiTegak),
    nilai('kaaba.hajar_aswad_tinggi', 'Hajar Aswad, tinggi', (tertinggi(hajar) + Math.min(...hajar.map((p) => p[1]))) / 2),
  ]
}

function ukurHijr(b: Bagian[]): Pengukuran[] {
  const s = sudutKaabah(b)
  const [iraqi, syami] = [s[1]!, s[2]!]
  const tengah: Titik = [(iraqi[0] + syami[0]) / 2, 0, (iraqi[2] + syami[2]) / 2]
  const panjang = datar(iraqi, syami)
  const keluar = [(syami[2] - iraqi[2]) / panjang, -(syami[0] - iraqi[0]) / panjang] as const
  const tanda = keluar[0] * tengah[0] + keluar[1] * tengah[2] > 0 ? 1 : -1
  const jauh = (p: Titik) => tanda * ((p[0] - tengah[0]) * keluar[0] + (p[2] - tengah[2]) * keluar[1])
  const r = ukuran('hijr.jari_jari_dalam')
  // Pusat busur dicari dari tiga titik dinding dalam yang paling jauh dari sisi Ka'bah.
  const pusatJauh = ukuran('hijr.kedalaman_dalam') - r
  const pusat: Titik = [tengah[0] + tanda * keluar[0] * pusatJauh, 0, tengah[2] + tanda * keluar[1] * pusatJauh]
  const dinding = semua(b, 'marmer').filter((p) => datar(p, pusat) > r - 0.3 && datar(p, pusat) < r + 2 && jauh(p) > 0.5)
  const lantai = dinding.filter((p) => p[1] < 0.01)
  const jari = lantai.map((p) => datar(p, pusat))
  const [dalam, luar] = [Math.min(...jari), Math.max(...jari)]
  /** Jarak tersempit antara dinding Ka'bah dan ujung dinding di sisi itu. */
  const celah = (sisi: Titik) => Math.min(...lantai.filter((p) => datar(p, sisi) < panjang / 1.6).map(jauh))
  return [
    nilai('hijr.dinding_tinggi', 'Hijr, tinggi dinding', tertinggi(dinding)),
    nilai('hijr.jari_jari_dalam', 'Hijr, jari-jari dalam', dalam),
    nilai('hijr.dinding_tebal', 'Hijr, tebal dinding', luar - dalam),
    nilai('hijr.celah_timur', 'Hijr, celah timur', celah(iraqi)),
    nilai('hijr.celah_barat', 'Hijr, celah barat', celah(syami)),
  ]
}

function ukurMaqam(b: Bagian[]): Pengukuran {
  const s = sudutKaabah(b)
  const kaca = semua(b, 'kaca')
  const p: Titik = [0, 1, 2].map((k) => kaca.reduce((n, v) => n + v[k]!, 0) / kaca.length) as Titik
  const jarak = Math.min(
    ...s.map((a, i) => {
      const c = s[(i + 1) % 4]!
      const [dx, dz] = [c[0] - a[0], c[2] - a[2]]
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz)))
      return Math.hypot(a[0] + dx * t - p[0], a[2] + dz * t - p[2])
    }),
  )
  return nilai('maqam.jarak_ke_kaaba', "Maqam Ibrahim, jarak ke Ka'bah", jarak)
}

const rata = (d: number[]) => d.reduce((a, c) => a + c, 0) / d.length

function ukurMenara(b: Bagian[]): Pengukuran[] {
  // Satu instans per menara; pucuknya selalu emas.
  const pucuk = b.filter((v) => v.bahan === 'emas').map((v) => ({ y: tertinggi(v.titik), x: v.titik[0]![0], z: v.titik[0]![2] }))
  const kelompok = (syarat: (p: { y: number; x: number; z: number }) => boolean) => pucuk.filter(syarat).map((p) => p.y)
  const perluasan = kelompok((p) => p.z < -100 && (p.x < -170 || p.z < -300))
  const fahd = kelompok((p) => (p.x < -190 && p.z > 100) || p.x > 90)
  const utama = pucuk.map((p) => p.y).filter((y) => !perluasan.includes(y) && !fahd.includes(y))
  if (pucuk.length !== ukuran('haram.menara_jumlah')) throw new Error(`ada ${pucuk.length} menara, seharusnya ${ukuran('haram.menara_jumlah')}`)
  return [
    nilai('haram.menara_tinggi_gerbang_utama', 'Menara gerbang utama', rata(utama)),
    nilai('haram.menara_tinggi_fahd_safa', 'Menara gerbang Fahd dan Safa', rata(fahd)),
    nilai('haram.menara_tinggi_perluasan_ketiga', 'Menara perluasan ketiga', rata(perluasan)),
  ]
}

/** Ukuran, nama, dan tapak tiap menara hotel di data/osm-haram.json. */
const HOTEL = [
  ['abraj.zamzam', 'Menara Zamzam', 'way/457669758'],
  ['abraj.hajar', 'Menara Hajar', 'way/457669759'],
  ['abraj.qibla', 'Menara Qibla', 'way/457669762'],
  ['abraj.maqam', 'Menara Maqam', 'way/457669764'],
  ['abraj.safa', 'Menara Safa', 'way/457669754'],
  ['abraj.marwah', 'Menara Marwah', 'way/457669755'],
] as const

/** Jarak mendatar titik ke tapak: nol di dalamnya. */
function keTapak(p: Titik, tapak: readonly (readonly [number, number])[]): number {
  let [dalam, dekat] = [false, Infinity]
  for (const [i, [ax, az]] of tapak.entries()) {
    const [bx, bz] = tapak[(i + 1) % tapak.length]!
    if (az > p[2] !== bz > p[2] && p[0] < ((bx - ax) * (p[2] - az)) / (bz - az) + ax) dalam = !dalam
    const [dx, dz] = [bx - ax, bz - az]
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[2] - az) * dz) / (dx * dx + dz * dz || 1)))
    dekat = Math.min(dekat, Math.hypot(ax + dx * t - p[0], az + dz * t - p[2]))
  }
  return dalam ? 0 : dekat
}

function ukurAbraj(b: Bagian[]): Pengukuran[] {
  const titik = semua(b)
  const jam = semua(b, 'jam')
  const muka = jam.slice(0, 4)
  const osm = JSON.parse(readFileSync(join(akar, 'data/osm-haram.json'), 'utf8')) as { unsur: { id: string; luar?: number[][][] }[] }
  const tapak = HOTEL.map(([, , way]) =>
    osm.unsur.find((u) => u.id === way)!.luar![0]!.slice(0, -1).map(([lon, lat]) => {
      const w = lonLatToWorld(degrees(lon!), degrees(lat!))
      return [w.x, w.z] as const
    }),
  )
  return [
    nilai('abraj.jam', 'Menara jam', tertinggi(titik)),
    nilai('abraj.muka_jam', 'Muka jam, sisi', Math.max(...muka.map((p) => p[1])) - Math.min(...muka.map((p) => p[1]))),
    ...HOTEL.map(([id, nama], i) =>
      // Menara sudut menonjol 2,6 m dari tapaknya; yang menempel ke menara tetangga tidak dihitung.
      nilai(id, nama, tertinggi(titik.filter((p) => keTapak(p, tapak[i]!) < 3 && tapak.every((t, k) => k === i || keTapak(p, t) > 5) && Math.hypot(p[0] + 66.5, p[2] - 486.4) > 46))),
    ),
  ]
}

/** Rumus Vincenty di elipsoid WGS84, terpisah dari proyeksi yang dipakai dunia. */
export function geodesik([lon1, lat1]: number[], [lon2, lat2]: number[]): number {
  const [a, f] = [6378137, 1 / 298.257223563]
  const b = a * (1 - f)
  const rad = Math.PI / 180
  const L = (lon2! - lon1!) * rad
  const [u1, u2] = [Math.atan((1 - f) * Math.tan(lat1! * rad)), Math.atan((1 - f) * Math.tan(lat2! * rad))]
  const [s1, c1, s2, c2] = [Math.sin(u1), Math.cos(u1), Math.sin(u2), Math.cos(u2)]
  let l = L
  for (let i = 0; i < 100; i++) {
    const [sl, cl] = [Math.sin(l), Math.cos(l)]
    const ss = Math.hypot(c2 * sl, c1 * s2 - s1 * c2 * cl)
    if (ss === 0) return 0
    const cs = s1 * s2 + c1 * c2 * cl
    const sigma = Math.atan2(ss, cs)
    const sa = (c1 * c2 * sl) / ss
    const ca2 = 1 - sa * sa
    const cm = cs - (2 * s1 * s2) / ca2
    const C = (f / 16) * ca2 * (4 + f * (4 - 3 * ca2))
    const lalu = l
    l = L + (1 - C) * f * sa * (sigma + C * ss * (cm + C * cs * (2 * cm * cm - 1)))
    if (Math.abs(l - lalu) < 1e-12) {
      const k = (ca2 * (a * a - b * b)) / (b * b)
      const A = 1 + (k / 16384) * (4096 + k * (-768 + k * (320 - 175 * k)))
      const B = (k / 1024) * (256 + k * (-128 + k * (74 - 47 * k)))
      const ds = B * ss * (cm + (B / 4) * (cs * (2 * cm * cm - 1) - (B / 6) * cm * (4 * ss * ss - 3) * (4 * cm * cm - 3)))
      return b * A * (sigma - ds)
    }
  }
  throw new Error('Vincenty tidak konvergen')
}

function ukurJarak() {
  const t = acuan.features.map((f) => ({ ...f.properties, lonlat: f.geometry.coordinates }))
  return t.flatMap((a, i) =>
    t.slice(i + 1).map((b) => {
      const dunia = distance(lonLatToWorld(degrees(a.lonlat[0]!), degrees(a.lonlat[1]!)), lonLatToWorld(degrees(b.lonlat[0]!), degrees(b.lonlat[1]!)))
      const nyata = geodesik(a.lonlat, b.lonlat)
      const persen = (Math.abs(dunia - nyata) / nyata) * 100
      return { dari: a.nama, ke: b.nama, geodesik_m: Math.round(nyata * 10) / 10, dunia_m: Math.round(dunia * 10) / 10, selisih_persen: Number(persen.toFixed(5)), lulus: persen < 0.1 }
    }),
  )
}

export async function ukurSemua(folder: string) {
  const baca = (nama: string) => bacaGlb(join(folder, `${nama}.glb`))
  const kaaba = await baca('kaaba')
  return [...ukurKaabah(kaaba), ...ukurHijr(kaaba), ukurMaqam(kaaba), ...ukurMenara(await baca('menara')), ...ukurAbraj(await baca('abraj'))]
}

if (import.meta.main) {
  const dunia = join(akar, 'apps/web/public/dunia')
  if (!existsSync(join(dunia, 'rilis.json'))) throw new Error('dunia belum dikemas. Jalankan: node scripts/kemas.ts')
  const rilis = JSON.parse(readFileSync(join(dunia, 'rilis.json'), 'utf8')) as { landmark: string }
  const ukuranLandmark = await ukurSemua(join(dunia, dirname(rilis.landmark)))
  const jarak = ukurJarak()
  const berkasKota = join(akar, 'pipeline/out/kota.json')
  const lama = existsSync(join(akar, 'docs/qa/akurasi.json')) ? (JSON.parse(readFileSync(join(akar, 'docs/qa/akurasi.json'), 'utf8')) as { kota: unknown }) : undefined
  const kota = existsSync(berkasKota) ? ringkasKota(JSON.parse(readFileSync(berkasKota, 'utf8')) as Kota) : lama?.kota
  const hasil = { kerangka: { lon_0: kerangka.lon_0, lat_0: kerangka.lat_0 }, landmark: ukuranLandmark, jarak, kota }
  writeFileSync(join(akar, 'docs/qa/akurasi.json'), `${JSON.stringify(hasil, null, 2)}\n`)
  for (const u of ukuranLandmark) console.log(`${u.lulus ? 'lulus' : 'GAGAL'}  ${u.tingkat}  ${u.nama}: ${u.terukur} dari ${u.registri} m`)
  console.log(`jarak antar titik acuan: selisih terbesar ${Math.max(...jarak.map((j) => j.selisih_persen))}%`)
  const gagal = ukuranLandmark.filter((u) => !u.lulus).length + jarak.filter((j) => !j.lulus).length
  if (gagal > 0) {
    console.error(`${gagal} pemeriksaan akurasi gagal`)
    process.exit(1)
  }
}

interface Kota {
  bangunan: number
  hilang_di_citra: number
  sumber_tinggi: { data: number; lantai: number; taksiran: number }
}
function ringkasKota(k: Kota) {
  // Label gedung mengikuti ukuran terlemahnya, jadi tinggi taksiran berarti C (keputusan 0001).
  return { bangunan: k.bangunan, dibuang_karena_sudah_rata: k.hilang_di_citra, tingkat_B: k.sumber_tinggi.data + k.sumber_tinggi.lantai, tingkat_C: k.sumber_tinggi.taksiran }
}
