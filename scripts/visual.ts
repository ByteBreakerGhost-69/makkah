// Regresi visual (PRD-21).
//   pnpm visual                     bandingkan semua pose dengan acuan
//   pnpm visual --pose kaaba-dekat  satu pose
//   pnpm visual --terima            jadikan hasil sekarang sebagai acuan baru
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, type Page } from '@playwright/test'
import { createServer } from 'vite'
import uji from '../data/kamera-uji.json' with { type: 'json' }
import type { EngineBridge, Mode } from '../packages/engine/src/bridge.ts'

/** Bagian piksel yang boleh berbeda. */
const AMBANG = 0.003
/** Beda per saluran yang masih dianggap sama, untuk pembulatan antar jalan. */
const TOLERANSI = 12

const akar = resolve(import.meta.dirname, '..')
const acuan = join(akar, 'tests/visual/acuan')
const keluaran = join(akar, 'test-results/visual')

export async function potretPose(page: Page, p: (typeof uji.pose)[number]): Promise<Buffer> {
  await page.evaluate(
    async ({ pose, waktu }) => {
      const e = (window as unknown as { engine: EngineBridge }).engine
      e.perintah({ jenis: 'waktu', waktu: Date.parse(waktu), hidup: false })
      for (let ulang = 0; ulang < 2; ulang++) {
        e.perintah({ jenis: 'pindah', pose, seketika: true })
        for (let i = 0, n = 0; n < 10 && i < 400; i++) {
          await new Promise((r) => setTimeout(r, 50))
          n = e.statistik().petakTertunda === 0 ? n + 1 : 0
        }
      }
    },
    { waktu: p.waktu, pose: { x: p.posisi[0]!, y: p.posisi[1]!, z: p.posisi[2]!, arah: p.arah, sudut: p.sudut, mode: p.mode as Mode } },
  )
  return page.screenshot()
}

/** Membandingkan dua PNG di dalam browser, supaya tidak perlu pustaka gambar. */
export async function bandingkan(page: Page, a: Buffer, b: Buffer, toleransi = TOLERANSI) {
  const hasil = await page.evaluate(
    async ({ acuan64, kini64, batas }) => {
      const baca = async (data: string) => {
        const g = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
        const k = new OffscreenCanvas(g.width, g.height).getContext('2d', { willReadFrequently: true })!
        k.drawImage(g, 0, 0)
        return k.getImageData(0, 0, g.width, g.height)
      }
      const [p, q] = [await baca(acuan64), await baca(kini64)]
      if (p.width !== q.width || p.height !== q.height) return { beda: 1, gambar: kini64 }
      const peta = new ImageData(p.width, p.height)
      let n = 0
      for (let i = 0; i < p.data.length; i += 4) {
        const d = Math.max(Math.abs(p.data[i]! - q.data[i]!), Math.abs(p.data[i + 1]! - q.data[i + 1]!), Math.abs(p.data[i + 2]! - q.data[i + 2]!))
        const lain = d > batas
        if (lain) n++
        peta.data.set(lain ? [255, 40, 30, 255] : [p.data[i]! >> 2, p.data[i + 1]! >> 2, p.data[i + 2]! >> 2, 255], i)
      }
      const kanvas = new OffscreenCanvas(p.width, p.height)
      kanvas.getContext('2d')!.putImageData(peta, 0, 0)
      const isi = new Uint8Array(await (await kanvas.convertToBlob()).arrayBuffer())
      return { beda: n / (p.width * p.height), gambar: btoa(Array.from(isi, (v) => String.fromCodePoint(v)).join('')) }
    },
    { acuan64: a.toString('base64'), kini64: b.toString('base64'), batas: toleransi },
  )
  return { beda: hasil.beda, gambar: Buffer.from(hasil.gambar, 'base64') }
}

export async function bukaDunia(kualitas = uji.kualitas) {
  const server = await createServer({ root: join(akar, 'apps/web'), logLevel: 'error', server: { port: 0 } })
  await server.listen()
  const browser = await chromium.launch({
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
    args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({ viewport: { width: uji.ukuran[0]!, height: uji.ukuran[1]! } })
  await page.goto(`${server.resolvedUrls!.local[0]}?harness=1&kualitas=${kualitas}&waktu=${encodeURIComponent(uji.pose[0]!.waktu)}`)
  await page.waitForFunction(() => (window as unknown as { dunia?: { getState(): { tahap: string } } }).dunia?.getState().tahap === 'siap', null, { timeout: 90_000 })
  await page.addStyleTag({ content: 'main, .muat, .kredit { display: none !important }' })
  return { page, tutup: async () => { await browser.close(); await server.close() } }
}

if (import.meta.main) {
  const terima = process.argv.includes('--terima')
  const satu = process.argv[process.argv.indexOf('--pose') + 1]
  const pose = process.argv.includes('--pose') ? uji.pose.filter((p) => p.id === satu) : uji.pose
  if (pose.length === 0) throw new Error(`pose "${satu}" tidak ada di data/kamera-uji.json`)
  mkdirSync(keluaran, { recursive: true })
  mkdirSync(acuan, { recursive: true })
  const { page, tutup } = await bukaDunia()
  const baris: string[] = []
  let gagal = 0
  try {
    for (const p of pose) {
      const kini = await potretPose(page, p)
      writeFileSync(join(keluaran, `${p.id}.png`), kini)
      const berkas = join(acuan, `${p.id}.png`)
      if (terima || !existsSync(berkas)) {
        writeFileSync(berkas, kini)
        console.log(`acuan baru  ${p.id}`)
        continue
      }
      const { beda, gambar } = await bandingkan(page, readFileSync(berkas), kini)
      writeFileSync(join(keluaran, `${p.id}-beda.png`), gambar)
      const lulus = beda <= AMBANG
      if (!lulus) gagal++
      console.log(`${lulus ? 'sama ' : 'BEDA '} ${(beda * 100).toFixed(3)}%  ${p.id}`)
      baris.push(`<section><h2>${p.id}: ${(beda * 100).toFixed(3)}%</h2><img src="../../tests/visual/acuan/${p.id}.png"><img src="${p.id}.png"><img src="${p.id}-beda.png"></section>`)
    }
  } finally {
    await tutup()
  }
  writeFileSync(join(keluaran, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Regresi visual</title><style>body{font:16px system-ui;margin:24px}img{width:32%;margin-right:1%}</style><p>Kiri acuan, tengah sekarang, kanan selisih.</p>${baris.join('\n')}`)
  if (gagal > 0) {
    console.error(`${gagal} pose berubah. Lihat test-results/visual/index.html`)
    process.exit(1)
  }
}
