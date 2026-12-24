// Selisih gambar WebGL dan WebGPU. Pakai setelah kedua uji=gambar dijalankan.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const data = ['webgl', 'webgpu'].map((r) =>
  readFileSync(join(import.meta.dirname, 'keluaran', `webgpu-tiles_${r}_gambar.png`)).toString('base64'),
)
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL })
const page = await browser.newPage()
const hasil = await page.evaluate(async (dua) => {
  const [a, b] = await Promise.all(
    dua.map(async (isi) => {
      const gambar = await createImageBitmap(await (await fetch(`data:image/png;base64,${isi}`)).blob())
      const k = new OffscreenCanvas(gambar.width, gambar.height).getContext('2d')
      k.drawImage(gambar, 0, 0)
      return k.getImageData(0, 0, gambar.width, gambar.height).data
    }),
  )
  let [jumlah, beda] = [0, 0]
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(...[0, 1, 2].map((c) => Math.abs(a[i + c] - b[i + c])))
    jumlah += d
    if (d > 16) beda++
  }
  const piksel = a.length / 4
  return { selisih_rata: +(jumlah / piksel).toFixed(3), persen_piksel_beda: +((beda / piksel) * 100).toFixed(3) }
}, data)
console.log(JSON.stringify(hasil))
await browser.close()
