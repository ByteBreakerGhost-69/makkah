// Poster layar muat dan tur gambar, dipotret dari dunia yang sama. Pakai: node scripts/buat-poster.ts
// Poster dibuat lebih lebar atau lebih tinggi dari layar mana pun, supaya `object-fit: cover` hanya
// memotong tepinya dan Ka'bah jatuh tepat di tempat yang sama dengan di 3D (AC-39.2).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, type Page } from '@playwright/test'
import { createServer } from 'vite'
import { TEMPAT } from '../packages/content/src/tempat.ts'
import type { EngineBridge } from '../packages/engine/src/bridge.ts'
import { memandang } from '../packages/engine/src/kamera/pose.ts'
import { worldPosition } from '../packages/geo/src/index.ts'
import { titikMuncul } from '../apps/web/src/dunia/muncul.ts'

const WAKTU = '2026-12-20T15:30:00+03:00'
const TUR = ['mataf', 'hajar-aswad', 'maqam-ibrahim', 'hijr-ismail', 'riwaq', 'atap-masjid', 'gerbang-abdulaziz', 'menara-jam']
const publik = resolve(import.meta.dirname, '../apps/web/public')
mkdirSync(join(publik, 'tur'), { recursive: true })

const server = await createServer({ root: resolve(import.meta.dirname, '../apps/web'), logLevel: 'error', server: { port: 0 } })
await server.listen()
const browser = await chromium.launch({
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist'],
})

async function buka(width: number, height: number, skala: number) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: skala })
  await page.goto(`${server.resolvedUrls!.local[0]}?harness=1&kualitas=ultra&waktu=${encodeURIComponent(WAKTU)}`)
  await page.waitForFunction(() => (window as unknown as { dunia?: { getState(): { tahap: string } } }).dunia?.getState().tahap === 'siap', null, { timeout: 90_000 })
  await page.addStyleTag({ content: 'main, .muat, .kredit { display: none !important }' })
  return page
}

async function potret(page: Page, mata: readonly number[], pandang: readonly number[], mode: 'jalan' | 'terbang', berkas: string, mutu: number, lebar?: number) {
  const pose = memandang(worldPosition(mata[0]!, mata[1]!, mata[2]!), worldPosition(pandang[0]!, pandang[1]!, pandang[2]!), mode)
  await page.evaluate(async (p) => {
    const e = (window as unknown as { engine: EngineBridge }).engine
    for (let ulang = 0; ulang < 2; ulang++) {
      e.perintah({ jenis: 'pindah', pose: p, seketika: true })
      for (let i = 0, n = 0; n < 8 && i < 300; i++) {
        await new Promise((r) => setTimeout(r, 60))
        n = e.statistik().petakTertunda === 0 ? n + 1 : 0
      }
    }
  }, pose)
  const png = await page.screenshot()
  const data = await page.evaluate(
    async ({ url, quality, tujuan }) => {
      const gambar = await createImageBitmap(await (await fetch(url)).blob())
      const w = tujuan ?? gambar.width
      const h = Math.round((gambar.height / gambar.width) * w)
      const kanvas = new OffscreenCanvas(w, h)
      const k = kanvas.getContext('2d')!
      k.imageSmoothingQuality = 'high'
      k.drawImage(gambar, 0, 0, w, h)
      const isi = new Uint8Array(await (await kanvas.convertToBlob({ type: 'image/webp', quality })).arrayBuffer())
      return btoa(Array.from(isi, (b) => String.fromCodePoint(b)).join(''))
    },
    { url: `data:image/png;base64,${png.toString('base64')}`, quality: mutu, tujuan: lebar },
  )
  const isi = Buffer.from(data, 'base64')
  writeFileSync(join(publik, berkas), isi)
  console.log(berkas, `${Math.round(isi.length / 1024)} KB`)
}

try {
  const lanskap = await buka(2100, 900, 1)
  const l = titikMuncul(2100, 900)
  await potret(lanskap, l.mata, l.pandang, 'jalan', 'poster-lanskap.webp', 0.62, 1680)
  await lanskap.close()
  const tegak = await buka(400, 960, 2)
  const t = titikMuncul(400, 960)
  await potret(tegak, t.mata, t.pandang, 'jalan', 'poster-potret.webp', 0.66, 720)
  await tegak.close()
  const tur = await buka(1280, 720, 1)
  for (const id of TUR) {
    const v = TEMPAT.find((x) => x.id === id)!
    await potret(tur, v.mata, v.pandang, v.mode, `tur/${id}.webp`, 0.72)
  }
} finally {
  await browser.close()
  await server.close()
}
