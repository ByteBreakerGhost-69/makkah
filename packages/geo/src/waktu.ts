import { Body, Equator, Horizon, Illumination, Observer } from 'astronomy-engine'
import kerangka from '../../../data/kerangka.json' with { type: 'json' }
import { type Degrees, degrees } from './frame.ts'

/** Makkah memakai UTC+3 sepanjang tahun, tanpa jam musim panas. */
export const GESER_MAKKAH_MS = 3 * 3600_000
const HARI_MS = 86_400_000

const pengamat = new Observer(kerangka.lat_0, kerangka.lon_0, 290)

export interface PosisiLangit {
  /** 0 di cakrawala, 90 di atas kepala. */
  readonly tinggi: Degrees
  /** Dari utara searah jarum jam. */
  readonly azimut: Degrees
}

function posisi(benda: Body, waktu: Date): PosisiLangit {
  const e = Equator(benda, waktu, pengamat, true, true)
  // Tanpa refraksi, sama dengan data/uji-matahari.json.
  const h = Horizon(waktu, pengamat, e.ra, e.dec, '')
  return { tinggi: degrees(h.altitude), azimut: degrees(h.azimuth) }
}

export const posisiMatahari = (waktu: Date) => posisi(Body.Sun, waktu)
export const posisiBulan = (waktu: Date) => posisi(Body.Moon, waktu)
/** Bagian piringan bulan yang terang, 0 sampai 1. */
export const terangBulan = (waktu: Date) => Illumination(Body.Moon, waktu).phase_fraction

/** Awal hari di Makkah yang memuat waktu itu. */
export const awalHari = (waktu: Date) =>
  new Date(Math.floor((waktu.getTime() + GESER_MAKKAH_MS) / HARI_MS) * HARI_MS - GESER_MAKKAH_MS)

/** Jam di Makkah sebagai pecahan, 0 sampai 24. */
export const jamMakkah = (waktu: Date) => (waktu.getTime() - awalHari(waktu).getTime()) / 3600_000

const HIJRIAH = new Intl.DateTimeFormat('id-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Riyadh',
})
const BULAN_HIJRIAH = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', timeZone: 'Asia/Riyadh' })

export const tanggalHijriah = (waktu: Date) => HIJRIAH.format(waktu)

export type NamaSalat = 'subuh' | 'terbit' | 'zuhur' | 'asar' | 'magrib' | 'isya'
export type WaktuSalat = Record<NamaSalat, Date>

/** Mencari saat matahari melewati satu ketinggian, di antara dua waktu yang mengapitnya. */
function saatTinggi(sasaran: number, dari: number, sampai: number): Date {
  let [a, b] = [dari, sampai]
  const naik = posisiMatahari(new Date(b)).tinggi > posisiMatahari(new Date(a)).tinggi
  for (let i = 0; i < 26; i++) {
    const m = (a + b) / 2
    if (posisiMatahari(new Date(m)).tinggi > sasaran === naik) b = m
    else a = m
  }
  return new Date((a + b) / 2)
}

/**
 * Perhitungan dengan sudut metode Umm al-Qura: subuh 18,5 derajat, isya 90 menit setelah magrib
 * (120 menit di bulan Ramadan), asar saat bayangan sepanjang benda. Bukan jadwal resmi.
 */
export function waktuSalat(waktu: Date): WaktuSalat {
  const awal = awalHari(waktu).getTime()
  // Kulminasi: pencarian ternari pada ketinggian di sekitar tengah hari.
  let [a, b] = [awal + 11 * 3600_000, awal + 14 * 3600_000]
  for (let i = 0; i < 40; i++) {
    const [p, q] = [a + (b - a) / 3, b - (b - a) / 3]
    if (posisiMatahari(new Date(p)).tinggi < posisiMatahari(new Date(q)).tinggi) a = p
    else b = q
  }
  const zuhur = (a + b) / 2
  const pagi = awal + 2 * 3600_000
  const malam = awal + 21 * 3600_000
  /** Tepi atas matahari di cakrawala, termasuk refraksi. */
  const CAKRAWALA = -0.833
  const puncak = posisiMatahari(new Date(zuhur)).tinggi
  const bayangan = 1 + Math.tan(((90 - puncak) * Math.PI) / 180)
  const magrib = saatTinggi(CAKRAWALA, zuhur, malam)
  const ramadan = BULAN_HIJRIAH.format(waktu) === '9'
  return {
    subuh: saatTinggi(-18.5, pagi, zuhur),
    terbit: saatTinggi(CAKRAWALA, pagi, zuhur),
    zuhur: new Date(zuhur),
    asar: saatTinggi((Math.atan(1 / bayangan) * 180) / Math.PI, zuhur, malam),
    magrib,
    isya: new Date(magrib.getTime() + (ramadan ? 120 : 90) * 60_000),
  }
}
