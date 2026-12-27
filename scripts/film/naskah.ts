// Naskah film: tiap adegan punya lintasan mata dan titik pandang dalam meter dunia (x timur, y atas, z selatan).
// Kamera tetap tunduk pada data/zona-terlarang.json: 30 m di atas Mataf, atau berjalan setinggi mata.
export type T3 = readonly [number, number, number]

export interface Adegan {
  readonly id: string
  readonly detik: number
  readonly mode: 'jalan' | 'terbang'
  readonly mata: readonly T3[]
  readonly pandang: readonly T3[]
  /** Waktu Makkah; bila dua, matahari bergerak di antaranya. */
  readonly waktu: readonly [string, string?]
  readonly judul?: string
  /** Hanya keterangan tempat dan ukuran yang ada di data/ukuran.json. */
  readonly teks?: string
}

const hari = (jam: string) => `2026-12-20T${jam}:00+03:00`
/** Busur mengelilingi satu titik. Sudut 0 ke timur, bertambah berlawanan jarum jam dilihat dari atas. */
const busur = (x: number, z: number, r: number, y: number, a0: number, a1: number, n = 9, y1 = y): T3[] =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1)
    const a = ((a0 + (a1 - a0) * t) * Math.PI) / 180
    return [x + r * Math.cos(a), y + (y1 - y) * t, z - r * Math.sin(a)]
  })

export const ADEGAN: readonly Adegan[] = [
  { id: 'fajar', detik: 28, mode: 'terbang', mata: [[2600, 900, 2900], [1500, 620, 1900], [700, 400, 1150]], pandang: [[-300, 120, 300], [-100, 120, 200], [-66, 160, 300]], waktu: [hari('06:52'), hari('07:25')], judul: 'Makkah, skala 1:1', teks: 'Rekonstruksi tiga dimensi. Satu meter di sini adalah satu meter di Makkah.' },
  { id: 'abraj-orbit', detik: 28, mode: 'terbang', mata: busur(-66, 486, 340, 240, 12, -78, 9, 420), pandang: [[-66, 230, 486], [-66, 380, 486], [-66, 430, 486]], waktu: [hari('08:20')], judul: 'Abraj Al Bait', teks: 'Menara jam setinggi 601 m, di selatan masjid' },
  { id: 'muka-jam', detik: 20, mode: 'terbang', mata: busur(-66, 486, 125, 430, -78, -128, 9, 468), pandang: [[-66, 446, 486], [-66, 452, 486]], waktu: [hari('09:12'), hari('09:20')], teks: 'Muka jam: 43 m tiap sisi' },
  { id: 'hotel', detik: 18, mode: 'terbang', mata: [[-250, 120, 300], [-225, 190, 285], [-190, 262, 268]], pandang: [[-150, 110, 420], [-140, 190, 420], [-120, 235, 430]], waktu: [hari('15:20')] },
  { id: 'turun-ke-masjid', detik: 22, mode: 'terbang', mata: [[-66, 330, 330], [10, 240, 300], [70, 150, 240]], pandang: [[-60, 0, 60], [-45, 0, -30], [-20, 0, -20]], waktu: [hari('15:40')], judul: 'Masjidil Haram', teks: 'Tiga belas menara mengelilingi masjid' },
  { id: 'orbit-masjid', detik: 30, mode: 'terbang', mata: busur(-60, -60, 330, 150, -35, 95, 13, 120), pandang: [[-50, 0, -40], [-70, 10, -80]], waktu: [hari('16:00')] },
  { id: 'menara', detik: 18, mode: 'terbang', mata: [[-2, 34, 214], [4, 78, 206], [2, 128, 194]], pandang: [[-33, 52, 155], [-33, 88, 155], [-33, 122, 155]], waktu: [hari('16:10')], judul: 'Menara', teks: 'Enam menara di gerbang utama, masing-masing 137 m' },
  { id: 'gerbang', detik: 26, mode: 'jalan', mata: [[-62, 1.6, 222], [-50, 1.6, 206], [-41, 1.6, 184]], pandang: [[-34, 17, 160], [-35, 14, 160], [-34, 7, 155]], waktu: [hari('15:30')], judul: 'Gerbang Raja Abdulaziz' },
  { id: 'lorong', detik: 32, mode: 'jalan', mata: [[-40, 1.6, 180], [-34, 1.6, 158], [-28, 1.6, 139], [-21.5, 1.6, 115], [-17, 1.6, 100], [-14.2, 1.6, 88], [-12.5, 1.6, 78], [-9.5, 1.6, 70], [-4, 1.6, 58], [-1, 1.6, 47]], pandang: [[-28, 4, 135], [-18, 4, 95], [-6, 4, 52], [0, 6, 0], [0, 7, 0]], waktu: [hari('15:30')] },
  { id: 'mataf', detik: 24, mode: 'jalan', mata: [[-1, 1.6, 47], [8, 1.6, 36], [22, 1.6, 22], [27, 1.6, 6]], pandang: [[0, 7, 0], [0, 6.6, 0]], waktu: [hari('15:40')], judul: "Ka'bah", teks: 'Tinggi 13,1 m' },
  { id: 'keliling', detik: 34, mode: 'jalan', mata: busur(0, 0, 24, 1.6, -12, 250, 25), pandang: [[0, 6.4, 0], [0, 6.4, 0]], waktu: [hari('09:40')] },
  { id: 'pintu', detik: 14, mode: 'jalan', mata: [[18, 1.6, -3.6], [15, 1.6, -3], [12.2, 1.6, -2.4]], pandang: [[5.6, 5, -1.2], [5.6, 4.4, -0.8]], waktu: [hari('09:50')], teks: "Pintu Ka'bah: tinggi 3,1 m, ambangnya 2,2 m di atas lantai" },
  { id: 'hijr', detik: 18, mode: 'jalan', mata: [[-2, 1.6, -26], [-11, 1.6, -23], [-19, 1.6, -15]], pandang: [[-4, 4, -5], [-4, 3.6, -5]], waktu: [hari('14:20')], judul: 'Hijr Ismail', teks: 'Dinding setengah lingkaran setinggi 1,32 m' },
  { id: 'maqam', detik: 14, mode: 'jalan', mata: [[21, 1.6, -15], [18.4, 1.6, -13], [17.4, 1.6, -9.6]], pandang: [[12.78, 1.9, -6.85], [12, 2.1, -6.4]], waktu: [hari('14:20')], judul: 'Maqam Ibrahim' },
  { id: 'riwaq', detik: 24, mode: 'jalan', mata: [[-75.6, 1.6, -24], [-77.6, 1.6, -14], [-79.6, 1.6, -4], [-81.2, 1.6, 5], [-76.4, 1.6, 11], [-74, 1.6, 16], [-71.2, 1.6, 21], [-68, 1.6, 26], [-64.8, 1.6, 31]], pandang: [[-60, 4, 0], [-68, 4.4, 22], [-52, 4.4, 48], [-30, 5, 40]], waktu: [hari('16:20')], judul: 'Riwaq', teks: 'Serambi berkubah di tepi Mataf' },
  { id: 'atas-mataf', detik: 24, mode: 'terbang', mata: busur(0, 0, 62, 34, 200, 320, 11, 48), pandang: [[0, 4, 0], [0, 4, 0]], waktu: [hari('12:10')] },
  { id: 'perluasan', detik: 22, mode: 'terbang', mata: [[-60, 74, -110], [-140, 66, -150], [-235, 82, -205]], pandang: [[-170, 48, -254], [-215, 48, -262], [-290, 46, -150]], waktu: [hari('16:30')], judul: 'Perluasan Raja Abdullah' },
  { id: 'senja', detik: 26, mode: 'terbang', mata: [[330, 175, -240], [290, 160, -150], [240, 150, -60]], pandang: [[-80, 60, 60], [-90, 70, 120], [-90, 90, 170]], waktu: [hari('17:05'), hari('18:32')] },
  { id: 'malam-mataf', detik: 24, mode: 'jalan', mata: busur(0, 0, 33, 1.6, 45, -20, 9), pandang: [[0, 6.5, 0], [0, 6.5, 0]], waktu: [hari('19:40')] },
  { id: 'malam-udara', detik: 20, mode: 'terbang', mata: busur(-60, -40, 350, 165, 62, 112, 7, 205), pandang: [[-50, 20, 40], [-60, 45, 110]], waktu: [hari('20:10')] },
  { id: 'jabal-nur', detik: 14, mode: 'terbang', mata: [[2750, 300, -2900], [3000, 330, -3150]], pandang: [[3477, 200, -3905], [3460, 210, -3880]], waktu: [hari('08:10')], judul: 'Jabal Nur', teks: 'Bukit tempat Gua Hira' },
  { id: 'jamarat', detik: 24, mode: 'terbang', mata: [[4180, 260, 640], [4420, 215, 560], [4780, 185, 480], [5120, 200, 520]], pandang: [[4760, 90, 170], [4800, 100, 180], [4860, 100, 190], [4830, 100, 180]], waktu: [hari('09:20')], judul: 'Jamarat', teks: 'Lima lantai, masing-masing 12 m' },
  { id: 'mina', detik: 24, mode: 'terbang', mata: [[5900, 260, 1750], [6500, 190, 1450], [7050, 165, 1130], [7500, 200, 900]], pandang: [[6900, 40, 900], [7200, 40, 700], [7600, 40, 420], [8000, 40, 300]], waktu: [hari('15:50')], judul: 'Mina', teks: 'Kota tenda di lembah sebelah timur masjid' },
  { id: 'muzdalifah', detik: 14, mode: 'terbang', mata: [[8868, 72, 4150], [8895, 64, 4122], [8935, 60, 4108]], pandang: [[8950, 28, 4017], [8950, 30, 4017]], waktu: [hari('16:45')], judul: 'Muzdalifah', teks: "Masjid Masy'aril Haram" },
  { id: 'namirah', detik: 16, mode: 'terbang', mata: [[14250, 130, 8080], [14340, 95, 8000], [14460, 80, 7960]], pandang: [[14540, 15, 7690], [14550, 20, 7690]], waktu: [hari('08:40')], judul: 'Arafah', teks: 'Masjid Namirah, enam menara setinggi 60 m' },
  { id: 'rahmah', detik: 20, mode: 'terbang', mata: [[16130, 92, 7700], [16230, 66, 7640], [16310, 58, 7590]], pandang: [[16380, 38, 7490], [16380, 44, 7490]], waktu: [hari('16:40')], judul: 'Jabal ar-Rahmah' },
  { id: 'penutup', detik: 22, mode: 'terbang', mata: [[60, 170, 60], [420, 330, -420], [900, 520, -950]], pandang: [[-60, 90, 300], [-60, 120, 300], [-60, 130, 300]], waktu: [hari('18:20')] },
]

export const TOTAL_DETIK = ADEGAN.reduce((n, a) => n + a.detik, 0)
