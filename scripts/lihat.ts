// Membuka dunia di browser sungguhan dan menyimpan tangkapan layar.
//   node scripts/lihat.ts <folder keluaran> nama='x,y,z,arah,sudut,mode[;waktu]' ...
//   Pilihan lingkungan: PW_CHANNEL, KUALITAS, UKURAN=390x844, WEBGL=1, JAMAAH=kosong|lengang|ramai, UI=1 supaya antarmuka ikut terpotret
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { keUrl, type Pose } from '../packages/engine/src/kamera/pose.ts'
import type { EngineBridge } from '../packages/engine/src/bridge.ts'

const WAKTU_BAWAAN = '2026-12-20T16:10:00+03:00'
const [folder = 'test-results/lihat', ...argumen] = process.argv.slice(2)
mkdirSync(folder, { recursive: true })
const server = await createServer({ root: resolve(import.meta.dirname, '../apps/web'), logLevel: 'error', server: { port: 0 } })
await server.listen()
const alamat = server.resolvedUrls!.local[0]!
const [lebar, tinggi] = (process.env.UKURAN ?? '1600x900').split('x').map(Number) as [number, number]
const browser = await chromium.launch({
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: lebar, height: tinggi } })
  const pesan = new Set<string>()
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && pesan.add(m.text().slice(0, 400)))
  page.on('pageerror', (e) => pesan.add(`${e.message}`.slice(0, 600)))
  const daftar = argumen.map((p) => {
    const [nama, isi] = p.split('=') as [string, string]
    const [angka, waktu = WAKTU_BAWAAN] = isi.split(';') as [string, string?]
    const [x, y, z, arah, sudut, mode] = angka.split(',')
    return { nama, waktu, pose: { x: Number(x), y: Number(y), z: Number(z), arah: Number(arah), sudut: Number(sudut), mode } as Pose }
  })
  const q = new URLSearchParams({ harness: '1', kualitas: process.env.KUALITAS ?? 'tinggi', waktu: daftar[0]!.waktu })
  if (process.env.WEBGL) q.set('webgl', '1')
  if (process.env.JAMAAH) q.set('jamaah', process.env.JAMAAH)
  await page.goto(`${alamat}?${q}#${keUrl(daftar[0]!.pose)}`)
  if (!process.env.UI) await page.addStyleTag({ content: 'main, .muat, .kredit { display: none !important }' })
  for (const d of daftar) {
    const mulai = Date.now()
    const hasil = await page
      .evaluate(async ({ pose, waktu }) => {
        const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms))
        const w = window as unknown as { engine?: EngineBridge }
        for (let i = 0; !w.engine && i < 200; i++) await tunggu(50)
        const e = w.engine
        if (!e) throw new Error('engine tidak jalan')
        e.perintah({ jenis: 'waktu', waktu: Date.parse(waktu), hidup: false })
        for (let ulang = 0; ulang < 2; ulang++) {
          e.perintah({ jenis: 'pindah', pose, seketika: true })
          for (let i = 0, tenang = 0; tenang < 6 && i < 400; i++) {
            await tunggu(60)
            tenang = e.statistik().petakTertunda === 0 ? tenang + 1 : 0
          }
        }
        return e.statistik()
      }, d)
      .catch((e: Error) => ({ GAGAL: e.message.slice(0, 300) }))
    await page.screenshot({ path: join(folder, `${d.nama}.png`) })
    console.log(d.nama, `${Date.now() - mulai} ms`, JSON.stringify(hasil))
  }
  for (const p of pesan) console.log('PESAN', p)
} finally {
  await browser.close()
  await server.close()
}
