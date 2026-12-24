// Pakai: node spikes/ukur.js <halaman> <kueri> [nama]. Contoh: node spikes/ukur.js webgpu-tiles "renderer=webgl&uji=fps"
// Beberapa pasang boleh diberikan sekaligus; dijalankan berurutan supaya angka GPU tidak saling mengganggu.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const keluaran = join(import.meta.dirname, 'keluaran')
mkdirSync(keluaran, { recursive: true })
const server = await createServer({ configFile: join(import.meta.dirname, 'vite.config.js'), logLevel: 'error', server: { port: 0 } })
await server.listen()
const alamat = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL,
  headless: !process.env.TAMPAK,
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--js-flags=--expose-gc', '--enable-precise-memory-info'],
})
try {
  for (const tugas of process.argv.slice(2)) {
    const [halaman, kueri] = tugas.split('?')
    const nama = `${halaman}_${kueri.replaceAll(/[a-z]+=/g, '').replaceAll('&', '_')}`
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    const pesan = new Set()
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && pesan.add(m.text().slice(0, 300)))
    page.on('pageerror', (e) => pesan.add(e.message.slice(0, 300)))
    await page.goto(`${alamat}${halaman}/index.html?${kueri}`)
    const hasil = await page
      .waitForFunction(() => globalThis.hasil, null, { timeout: Number(process.env.BATAS_MS ?? 15000) })
      .then(() => page.evaluate(() => globalThis.hasil))
      .catch((e) => ({ GAGAL: e.message.slice(0, 400) }))
    await page.screenshot({ path: join(keluaran, `${nama}.png`), timeout: 10000 }).catch(() => pesan.add('tangkapan layar gagal'))
    const catatan = { ...hasil, pesan: [...pesan] }
    writeFileSync(join(keluaran, `${nama}.json`), JSON.stringify(catatan, null, 2))
    console.log(nama, JSON.stringify(catatan))
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
