// Profil performa di mesin nyata (PRD-21). Pakai: node scripts/perf.ts [rute ...]
//   KUALITAS=sedang UKURAN=1920x1080 WEBGL=1 PW_CHANNEL=msedge
import { appendFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import type { EngineBridge } from '../packages/engine/src/bridge.ts'
import { keUrl, type Pose } from '../packages/engine/src/kamera/pose.ts'

type Titik = readonly [x: number, y: number, z: number, arah: number, sudut: number]
const RUTE: Record<string, { mode: Pose['mode']; titik: Titik[] }> = {
  mataf: { mode: 'jalan', titik: [[24, 1.6, -30, 218, 7], [36, 1.6, 4, 262, 7], [14, 1.6, 38, 340, 7], [-30, 1.6, 26, 48, 7], [-30, 1.6, -20, 124, 7], [24, 1.6, -30, 218, 7]] },
  'haram-mina': { mode: 'terbang', titik: [[60, 110, 210, 342, -28], [900, 320, 300, 95, -12], [3200, 420, 500, 90, -12], [5200, 380, 900, 80, -14], [7000, 420, 1700, 40, -18]] },
  udara: { mode: 'terbang', titik: [[-900, 700, 1500, 35, -24], [1800, 900, 1900, 320, -26], [2200, 1000, -1500, 230, -26], [-1500, 800, -1600, 130, -24], [-900, 700, 1500, 35, -24]] },
}
const FRAME = 150
const pilihan = process.argv.slice(2)
const rute = pilihan.length > 0 ? pilihan : Object.keys(RUTE)
const server = await createServer({ root: resolve(import.meta.dirname, '../apps/web'), logLevel: 'error', server: { port: 0 } })
await server.listen()
const [lebar, tinggi] = (process.env.UKURAN ?? '1920x1080').split('x').map(Number) as [number, number]
const kualitas = process.env.KUALITAS ?? 'tinggi'
const browser = await chromium.launch({
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'],
})
mkdirSync('docs/perf', { recursive: true })
try {
  for (const nama of rute) {
    const { mode, titik } = RUTE[nama]!
    const pose = (t: Titik): Pose => ({ x: t[0], y: t[1], z: t[2], arah: t[3], sudut: t[4], mode })
    const page = await browser.newPage({ viewport: { width: lebar, height: tinggi } })
    const q = new URLSearchParams({ harness: '1', kualitas, waktu: '2026-12-20T15:30:00+03:00' })
      if (process.env.WEBGL) q.set('webgl', '1')
    if (process.env.JAMAAH) q.set('jamaah', process.env.JAMAAH)
    const mulai = Date.now()
    await page.goto(`${server.resolvedUrls!.local[0]}?${q}#${keUrl(pose(titik[0]!))}`)
    await page.waitForFunction(() => (window as unknown as { dunia?: { getState(): { tahap: string } } }).dunia?.getState().tahap === 'siap', null, { timeout: 60_000 })
    const siap = Date.now() - mulai
    const hasil = await page.evaluate(
      async ({ jalur, frame }) => {
        const e = (window as unknown as { engine: EngineBridge }).engine
        const rAF = () => new Promise<number>((r) => requestAnimationFrame(r))
        const tunggu = async () => {
          for (let i = 0, n = 0; n < 8 && i < 600; i++) {
            await rAF()
            n = e.statistik().petakTertunda === 0 ? n + 1 : 0
          }
        }
        // Putaran pertama hanya memanaskan cache petak dan shader.
        for (const p of jalur) {
          e.perintah({ jenis: 'pindah', pose: p, seketika: true })
          await tunggu()
        }
        const waktu: number[] = []
        let [segitiga, drawCall] = [0, 0]
        let lalu = await rAF()
        for (let i = 0; i < frame; i++) {
          const u = (i / frame) * (jalur.length - 1)
          const [a, b] = [jalur[Math.floor(u)]!, jalur[Math.floor(u) + 1]!]
          const t = u % 1
          const m = (dari: number, ke: number) => dari + (ke - dari) * t
          const putar = ((b.arah - a.arah + 540) % 360) - 180
          e.perintah({ jenis: 'pindah', seketika: true, pose: { x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), arah: a.arah + putar * t, sudut: m(a.sudut, b.sudut), mode: a.mode } })
          const kini = await rAF()
          waktu.push(kini - lalu)
          lalu = kini
          const s = e.statistik()
          segitiga = Math.max(segitiga, s.segitiga)
          drawCall = Math.max(drawCall, s.drawCall)
        }
        waktu.sort((a, b) => a - b)
        const p = (k: number) => Number(waktu[Math.floor(waktu.length * k)]!.toFixed(1))
        return { p50: p(0.5), p95: p(0.95), maks: p(0.999), segitiga, drawCall, cacheMB: Math.round(e.statistik().cacheMB) }
      },
      { jalur: titik.map(pose), frame: FRAME },
    )
    const catatan = { tanggal: new Date().toISOString().slice(0, 16), rute: nama, kualitas, ukuran: `${lebar}x${tinggi}`, renderer: process.env.WEBGL ? 'webgl' : 'webgpu', siap_ms: siap, ...hasil }
    console.log(JSON.stringify(catatan))
    appendFileSync('docs/perf/riwayat.jsonl', `${JSON.stringify(catatan)}\n`)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
