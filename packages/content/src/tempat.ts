/** Titik dalam meter dunia: x timur, y atas, z selatan. */
type Titik = readonly [number, number, number]

export interface Tempat {
  readonly id: string
  readonly nama: string
  /** Nama Arab menurut OpenStreetMap. */
  readonly arab: string
  readonly kawasan: 'Masjidil Haram' | 'Sekitar masjid' | 'Masyair' | 'Kota'
  readonly keterangan: string
  readonly mata: Titik
  readonly pandang: Titik
  readonly mode: 'jalan' | 'terbang'
  /** Ejaan lain yang sering diketik. */
  readonly ejaan: readonly string[]
}

/** Kamera terbang mengikuti tanah sendiri, jadi y di sini hanya tinggi awal. */
export const TEMPAT: readonly Tempat[] = [
  { id: 'mataf', nama: 'Mataf', arab: 'المطاف', kawasan: 'Masjidil Haram', keterangan: "Pelataran di sekeliling Ka'bah", mata: [25, 1.6, -30], pandang: [0, 6.4, 0], mode: 'jalan', ejaan: ["ka'bah", 'kabah', 'kaaba', 'kakbah', 'tawaf', 'thawaf', 'masjidil haram', 'haram'] },
  { id: 'hajar-aswad', nama: 'Hajar Aswad', arab: 'الحجر الأسود', kawasan: 'Masjidil Haram', keterangan: "Sudut timur Ka'bah", mata: [15.5, 1.6, 6.8], pandang: [6.6, 2.6, 0.6], mode: 'jalan', ejaan: ['hajar', 'aswad', 'batu hitam', 'hajarul aswad'] },
  { id: 'maqam-ibrahim', nama: 'Maqam Ibrahim', arab: 'مقام إبراهيم', kawasan: 'Masjidil Haram', keterangan: "Di seberang pintu Ka'bah", mata: [18.2, 1.6, -10.6], pandang: [9, 3, -4.4], mode: 'jalan', ejaan: ['maqam', 'makam ibrahim', 'magam'] },
  { id: 'hijr-ismail', nama: 'Hijr Ismail', arab: 'حجر إسماعيل', kawasan: 'Masjidil Haram', keterangan: "Dinding setengah lingkaran di barat laut Ka'bah", mata: [-15.5, 1.6, -21], pandang: [-4, 4, -5], mode: 'jalan', ejaan: ['hijir', 'hatim', 'hateem', 'ismail'] },
  { id: 'riwaq', nama: 'Riwaq', arab: 'الرواق', kawasan: 'Masjidil Haram', keterangan: 'Serambi berkubah di tepi Mataf', mata: [-46, 1.6, -64], pandang: [0, 5, 0], mode: 'jalan', ejaan: ['serambi', 'riwak', 'utsmani'] },
  { id: 'atap-masjid', nama: 'Masjidil Haram dari atas', arab: 'المسجد الحرام', kawasan: 'Masjidil Haram', keterangan: 'Seluruh masjid, dari arah menara jam', mata: [66, 172, 258], pandang: [-46, 0, -56], mode: 'terbang', ejaan: ['udara', 'atas', 'masjidil haram'] },
  { id: 'gerbang-abdulaziz', nama: 'Gerbang Raja Abdulaziz', arab: 'باب الملك عبدالعزيز', kawasan: 'Sekitar masjid', keterangan: 'Gerbang utama di sisi selatan', mata: [-46, 1.6, 214], pandang: [-32, 16, 150], mode: 'jalan', ejaan: ['king abdul aziz', 'bab abdul aziz', 'pintu 1', 'gate 1'] },
  { id: 'menara-jam', nama: 'Menara jam', arab: 'أبراج البيت', kawasan: 'Sekitar masjid', keterangan: 'Abraj Al Bait, di selatan masjid', mata: [170, 260, 40], pandang: [-66, 330, 486], mode: 'terbang', ejaan: ['zamzam tower', 'abraj', 'abraj al bait', 'clock tower', 'jam makkah'] },
  { id: 'jabal-nur', nama: 'Jabal Nur', arab: 'جبل النور', kawasan: 'Kota', keterangan: 'Bukit tempat Gua Hira', mata: [2600, 430, -3050], pandang: [3477, 250, -3905], mode: 'terbang', ejaan: ['gua hira', 'hira', 'jabal noor', 'jabal nour'] },
  { id: 'jabal-tsur', nama: 'Jabal Tsur', arab: 'جبل ثور', kawasan: 'Kota', keterangan: 'Gunung di selatan kota', mata: [1500, 640, 3900], pandang: [2456, 400, 5039], mode: 'terbang', ejaan: ['gua tsur', 'thawr', 'thaur', 'tsaur', 'sur'] },
  { id: 'jamarat', nama: 'Jamarat', arab: 'الجمرات', kawasan: 'Masyair', keterangan: 'Jembatan tempat melontar jumrah', mata: [4180, 210, 620], pandang: [4830, 0, 170], mode: 'terbang', ejaan: ['jumrah', 'jamrah', 'lempar jumrah', 'aqabah', 'ula', 'wustha'] },
  { id: 'mina', nama: 'Mina', arab: 'منى', kawasan: 'Masyair', keterangan: 'Lembah tenda di timur masjid', mata: [5600, 330, 2150], pandang: [7000, 0, 1050], mode: 'terbang', ejaan: ['tenda mina', 'muna'] },
  { id: 'muzdalifah', nama: 'Muzdalifah', arab: 'مزدلفة', kawasan: 'Masyair', keterangan: 'Antara Mina dan Arafah', mata: [7900, 380, 5000], pandang: [9200, 0, 4000], mode: 'terbang', ejaan: ['muzdalifa', 'musdalifah'] },
  { id: 'arafah', nama: 'Arafah', arab: 'عرفات', kawasan: 'Masyair', keterangan: 'Dataran wukuf dan Jabal Rahmah', mata: [15700, 330, 8500], pandang: [16380, 20, 7490], mode: 'terbang', ejaan: ['arafat', 'jabal rahmah', 'wukuf', 'jabal rahma'] },
]

const lurus = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f'’`-]/g, '')
    .replaceAll(/\s+/g, ' ')
    .trim()

/** Jarak sunting Levenshtein, dihentikan bila melebihi batas. */
function sunting(a: string, b: string, batas: number): number {
  if (Math.abs(a.length - b.length) > batas) return batas + 1
  let lalu = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const kini = [i]
    for (let j = 1; j <= b.length; j++) {
      kini[j] = Math.min(kini[j - 1]! + 1, lalu[j]! + 1, lalu[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    lalu = kini
  }
  return lalu[b.length]!
}

/** Nilai kecocokan; makin kecil makin cocok. undefined berarti tidak cocok. */
function cocok(kueri: string, kata: string): number | undefined {
  if (kata === kueri) return 0
  if (kata.startsWith(kueri)) return 1
  if (kata.split(' ').some((k) => k.startsWith(kueri))) return 2
  if (kueri.length >= 3 && kata.includes(kueri)) return 3
  const batas = kueri.length <= 3 ? 0 : kueri.length <= 6 ? 1 : 2
  // Salah ketik dibandingkan dengan awal kata, supaya hasil muncul sebelum selesai mengetik.
  for (const k of [kata, ...kata.split(' ')]) {
    const d = Math.min(sunting(kueri, k, batas), sunting(kueri, k.slice(0, kueri.length), batas))
    if (d <= batas) return 4 + d
  }
  return undefined
}

/** Pencarian tempat yang memaklumi ejaan dan salah ketik. Kueri kosong mengembalikan semuanya. */
export function cariTempat(kueri: string): Tempat[] {
  const q = lurus(kueri)
  if (!q) return [...TEMPAT]
  return TEMPAT.flatMap((t) => {
    const nilai = [t.nama, ...t.ejaan].map((n, i) => {
      const c = cocok(q, lurus(n))
      return c === undefined ? undefined : c + (i === 0 ? 0 : 0.5)
    })
    const terbaik = Math.min(...nilai.filter((n) => n !== undefined))
    return Number.isFinite(terbaik) ? [{ t, terbaik }] : []
  })
    .toSorted((a, b) => a.terbaik - b.terbaik)
    .map(({ t }) => t)
}
