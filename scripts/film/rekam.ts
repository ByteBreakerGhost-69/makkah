// Merekam film dari dunia yang sebenarnya, satu frame demi satu, lalu menyatukannya menjadi MP4.
//   node scripts/film/rekam.ts [adegan ...]       merekam semua atau sebagian adegan
//   CEK=1 node scripts/film/rekam.ts              hanya tiga gambar per adegan, untuk memeriksa bingkainya
//   Pilihan: PW_CHANNEL, KELUARAN, FPS (30), SKALA (1; 1.5 berarti digambar lebih besar lalu dikecilkan)
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import type { EngineBridge } from '../../packages/engine/src/bridge.ts'
import { ADEGAN, type Adegan, type T3 } from './naskah.ts'

const [LEBAR, TINGGI] = [1920, 1080]
const FPS = Number(process.env.FPS ?? 30)
const SKALA = Number(process.env.SKALA ?? 1)
const cek = Boolean(process.env.CEK)
const akar = resolve(import.meta.dirname, '../..')
const folder = resolve(process.env.KELUARAN ?? join(akar, 'test-results/film'))
mkdirSync(folder, { recursive: true })

/** Kurva Catmull-Rom yang melewati semua titik; t 0 sampai 1. */
function kurva(p: readonly T3[], t: number): T3 {
  if (p.length === 1) return p[0]!
  const u = Math.min(t, 0.999_999) * (p.length - 1)
  const i = Math.floor(u)
  const f = u - i
  const q = (k: number): T3 => {
    // Ujungnya diteruskan lurus supaya awal dan akhir tidak melengkung.
    if (k < 0) return p[0]!.map((v, j) => 2 * v - p[1]![j]!) as unknown as T3
    if (k >= p.length) return p.at(-1)!.map((v, j) => 2 * v - p.at(-2)![j]!) as unknown as T3
    return p[k]!
  }
  const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]
  return [0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * f + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * f * f + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * f ** 3)) as unknown as T3
}

/** Kurva yang sama dengan laju tetap, walau jarak antar titiknya berbeda-beda. */
const TABEL = new WeakMap<readonly T3[], number[]>()
function kurvaRata(p: readonly T3[], t: number): T3 {
  const N = 600
  let s = TABEL.get(p)
  if (!s) {
    s = [0]
    for (let i = 1, lalu = kurva(p, 0); i <= N; i++) {
      const k = kurva(p, i / N)
      s.push(s[i - 1]! + Math.hypot(k[0] - lalu[0], k[1] - lalu[1], k[2] - lalu[2]))
      lalu = k
    }
    TABEL.set(p, s)
  }
  const cari = t * s[N]!
  let i = s.findIndex((v) => v >= cari)
  if (i < 1) i = 1
  return kurva(p, (i - 1 + (cari - s[i - 1]!) / (s[i]! - s[i - 1]! || 1)) / N)
}

/** Berangkat dan berhenti dengan halus, tetapi laju di tengahnya tetap. */
const landai = (t: number) => {
  const r = 0.14
  const s = (x: number) => (x * x) / (2 * r)
  const penuh = 1 - r
  if (t < r) return s(t) / penuh
  if (t > 1 - r) return 1 - s(1 - t) / penuh
  return (t - r / 2) / penuh
}

interface Frame {
  pose: { x: number; y: number; z: number; arah: number; sudut: number; mode: string }
  waktu: number
}

function frame(a: Adegan, i: number, n: number): Frame {
  const t = landai(i / (n - 1))
  const [m, p] = [kurvaRata(a.mata, t), kurva(a.pandang, t)]
  const [dx, dy, dz] = [p[0] - m[0], p[1] - m[1], p[2] - m[2]]
  const [w0, w1] = [Date.parse(a.waktu[0]), Date.parse(a.waktu[1] ?? a.waktu[0])]
  return {
    pose: { x: m[0], y: m[1], z: m[2], arah: ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360, sudut: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI, mode: a.mode },
    waktu: w0 + (w1 - w0) * (i / (n - 1)),
  }
}

/** ffmpeg yang menerima JPEG berurutan dan menulis satu adegan. */
function sandikan(berkas: string) {
  const sementara = berkas.replace(/\.mp4$/, '.sebagian.mp4')
  const warna = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
  const ff = spawn(
    'ffmpeg',
    ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-threads', '4', '-g', String(FPS * 2), ...warna, '-video_track_timescale', '30000', sementara],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const tutup = new Promise<number | null>((r) => ff.on('close', r))
  return {
    tulis: (isi: Buffer) => new Promise<void>((r) => (ff.stdin.write(isi) ? r() : ff.stdin.once('drain', r))),
    async selesai() {
      ff.stdin.end()
      const kode = await tutup
      if (kode !== 0) throw new Error(`ffmpeg berhenti dengan kode ${kode}`)
      renameSync(sementara, berkas)
    },
  }
}
let penyandi: ReturnType<typeof sandikan> | undefined

const pilihan = process.argv.slice(2)
const daftar = ADEGAN.filter((a) => pilihan.length === 0 || pilihan.includes(a.id))
// Hasil build, bukan server pengembangan: jauh lebih sedikit berkas dan memori. Jalankan `pnpm build` dulu.
const server = await preview({ root: join(akar, 'apps/web'), logLevel: 'error', preview: { port: 4188, strictPort: false },
  plugins: [
    {
      name: 'penerima-frame',
      // Di alamat yang sama dengan halamannya, supaya browser tidak menahannya sebagai akses jaringan lokal.
      configurePreviewServer(s) {
        s.middlewares.use('/__frame', (minta, jawab) => {
          const potong: Buffer[] = []
          minta.on('data', (d: Buffer) => potong.push(d))
          minta.on('end', () => void penyandi?.tulis(Buffer.concat(potong)).then(() => jawab.writeHead(204).end()))
        })
      },
    },
  ],
})
const browser = await chromium.launch({
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: LEBAR, height: TINGGI }, deviceScaleFactor: SKALA })
  const catat = (s: string) => console.log(new Date().toTimeString().slice(0, 8), s)
  page.on('console', (m) => (m.type() === 'error' || (m.type() === 'info' && m.text().startsWith('frame'))) && catat(` ${m.text().slice(0, 200)}`))
  page.on('pageerror', (e) => console.error('halaman:', e.message))
  // Browser tanpa jendela kadang berhenti membunyikan requestAnimationFrame saat GPU sibuk, jadi ada
  // pewaktu cadangan. Semua yang menunggu satu detak dijalankan dalam satu tugas yang sama, jadi
  // kanvas masih berisi frame yang baru digambar mesin.
  await page.addInitScript(() => {
    let antre = new Map<number, FrameRequestCallback>()
    let nomor = 0
    let cadangan = 0
    const asli = window.requestAnimationFrame.bind(window)
    const detak = () => {
      clearTimeout(cadangan)
      const kini = antre
      if (kini.size === 0) return
      antre = new Map()
      const t = performance.now()
      for (const f of kini.values()) f(t)
    }
    window.requestAnimationFrame = (f) => {
      if (antre.size === 0) {
        asli(detak)
        cadangan = window.setTimeout(detak, 250)
      }
      antre.set(++nomor, f)
      return nomor
    }
    window.cancelAnimationFrame = (n) => void antre.delete(n)
  })
  await page.goto(`${server.resolvedUrls!.local[0]}?harness=1&kualitas=${process.env.KUALITAS ?? 'tinggi'}&waktu=${encodeURIComponent(ADEGAN[0]!.waktu[0])}`, { timeout: 120_000 })
  await page.waitForFunction(() => (window as unknown as { dunia?: { getState(): { tahap: string } } }).dunia?.getState().tahap === 'siap', null, { timeout: 240_000, polling: 400 })
  catat('dunia siap')
  await page.addStyleTag({ content: 'main, .muat, .kredit { display: none !important }' })
  for (const a of daftar) {
    const mulai = Date.now()
    const n = Math.round(a.detik * FPS)
    const semua = Array.from({ length: n }, (_, i) => frame(a, i, n))
    penyandi = cek ? undefined : sandikan(join(folder, `${a.id}.mp4`))
    const gambar = await page.evaluate(
      async ({ bingkai, judul, teks, fps, contoh, lebar, tinggi, pertama, terakhir }) => {
        const w = window as unknown as { engine: EngineBridge }
        const e = w.engine
        await document.fonts.load('600 60px "Atkinson Hyperlegible Next Variable"')
        const kanvas = document.querySelector('canvas')!
        const hasil = new OffscreenCanvas(lebar, tinggi)
        const k = hasil.getContext('2d', { alpha: false })!
        k.imageSmoothingQuality = 'high'
        const raf = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
        const gambarUlang = async (f: Frame) => {
          const d = e.statistik().frameDigambar
          e.perintah({ jenis: 'pindah', seketika: true, pose: f.pose as never })
          while (e.statistik().frameDigambar === d) await raf()
        }
        let waktuLalu = 0
        const atur = async (f: Frame, tenang: number) => {
          if (Math.abs(f.waktu - waktuLalu) > 900) {
            e.perintah({ jenis: 'waktu', waktu: f.waktu, hidup: false })
            waktuLalu = f.waktu
          }
          await gambarUlang(f)
          for (let i = 0, ulang = 0; ulang < tenang && i < 900; i++) {
            if (e.statistik().petakTertunda === 0) ulang++
            else await new Promise((r) => setTimeout(r, 15))
            await gambarUlang(f)
          }
        }
        const huruf = '"Atkinson Hyperlegible Next Variable", sans-serif'
        const lukis = (i: number) => {
          k.globalAlpha = 1
          k.drawImage(kanvas, 0, 0, lebar, tinggi)
          const [detik, sisa] = [i / fps, (bingkai.length - 1 - i) / fps]
          const munculTeks = Math.max(0, Math.min(1, (detik - 0.9) / 0.9, (8 - detik) / 1.1, (sisa - 0.6) / 0.8))
          if ((judul || teks) && munculTeks > 0) {
            // Bayangan lembut di sudut supaya huruf tetap terbaca di atas marmer putih.
            const g = k.createLinearGradient(0, tinggi, 0, tinggi - 420)
            g.addColorStop(0, `rgba(20,16,13,${0.62 * munculTeks})`)
            g.addColorStop(1, 'rgba(20,16,13,0)')
            k.fillStyle = g
            k.fillRect(0, tinggi - 420, lebar, 420)
            k.globalAlpha = munculTeks
            k.fillStyle = '#f4eee3'
            if (judul) {
              k.font = `600 66px ${huruf}`
              k.fillText(judul, 96, tinggi - (teks ? 142 : 100))
            }
            if (teks) {
              k.font = `400 33px ${huruf}`
              k.fillText(teks, 98, tinggi - 90)
            }
          }
          // Label ini selalu ada, supaya gambarnya tidak disangka rekaman asli.
          k.globalAlpha = 1
          k.font = `500 22px ${huruf}`
          const l = k.measureText('Rekonstruksi 3D').width
          k.fillStyle = 'rgba(30,26,23,.62)'
          k.beginPath()
          k.roundRect(lebar - 48 - l - 28, tinggi - 76, l + 28, 40, 3)
          k.fill()
          k.fillStyle = '#f4eee3'
          k.fillText('Rekonstruksi 3D', lebar - 48 - l - 14, tinggi - 49)
          // Antar adegan memudar lewat gelap; pembuka dan penutup lebih lama.
          const gelap = 1 - Math.min(1, detik / (pertama ? 2.2 : 0.55), sisa / (terakhir ? 3 : 0.55))
          if (gelap > 0) {
            k.fillStyle = `rgba(14,11,9,${gelap})`
            k.fillRect(0, 0, lebar, tinggi)
          }
        }
        const pngs: string[] = []
        const ke64 = (b: Uint8Array) => {
          let s = ''
          for (let i = 0; i < b.length; i += 32_768) s += String.fromCharCode(...b.subarray(i, i + 32_768))
          return btoa(s)
        }
        await atur(bingkai[0]!, 10)
        performance.mark('mulai')
        if (contoh) {
          for (const t of [0.08, 0.5, 0.92]) {
            const i = Math.round(t * (bingkai.length - 1))
            await atur(bingkai[i]!, 8)
            lukis(Math.max(i, fps * 3 > bingkai.length / 2 ? i : t < 0.1 ? fps * 3 : i))
            pngs.push(ke64(new Uint8Array(await (await hasil.convertToBlob({ type: 'image/jpeg', quality: 0.85 })).arrayBuffer())))
          }
          return pngs
        }
        // Satu frame dikirim selagi yang berikutnya digambar; urutannya tetap terjaga.
        let lalu: Promise<unknown> = Promise.resolve()
        for (const [i, f] of bingkai.entries()) {
          if (i % 150 === 0) console.info(`frame ${i}`)
          await atur(f, 1)
          lukis(i)
          const isi = await hasil.convertToBlob({ type: 'image/jpeg', quality: 0.95 })
          await lalu
          lalu = fetch('/__frame', { method: 'POST', body: isi })
        }
        await lalu
        return pngs
      },
      { bingkai: semua, judul: a.judul, teks: a.teks, fps: FPS, contoh: cek, lebar: LEBAR, tinggi: TINGGI, pertama: a === ADEGAN[0], terakhir: a === ADEGAN.at(-1) },
    )
    await penyandi?.selesai()
    gambar.forEach((g, i) => writeFileSync(join(folder, `cek-${a.id}-${i}.jpg`), Buffer.from(g, 'base64')))
    catat(`${a.id}: ${n} frame, ${((Date.now() - mulai) / 1000).toFixed(1)} dtk, ${((Date.now() - mulai) / n).toFixed(0)} ms per frame`)
  }
} finally {
  await browser.close()
  await server.close()
}

if (!cek && ADEGAN.every((a) => existsSync(join(folder, `${a.id}.mp4`)))) {
  const isi = join(folder, 'daftar.txt')
  writeFileSync(isi, ADEGAN.map((a) => `file '${a.id}.mp4'`).join('\n'))
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', isi, '-c', 'copy', '-movflags', '+faststart', '-metadata', 'title=Makkah 1:1', join(folder, 'makkah-1-1.mp4')])
  console.log('selesai:', join(folder, 'makkah-1-1.mp4'))
}
