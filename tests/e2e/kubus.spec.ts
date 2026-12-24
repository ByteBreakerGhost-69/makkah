import { expect, test } from '@playwright/test'

test('kubus uji tampil lewat engine tanpa galat', async ({ page }, info) => {
  const galat: string[] = []
  page.on('pageerror', (e) => galat.push(e.message))
  page.on('console', (pesan) => {
    if (pesan.type() === 'error') galat.push(pesan.text())
  })

  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Kubus uji, sisi 1 meter')
  await expect(page.locator('canvas')).toHaveCount(1)

  const gambar = await page.screenshot({ path: info.outputPath('kubus.png') })
  // Titik tengah layar harus berwarna kubus (merah jauh di atas biru), bukan latar krem.
  const [merah = 0, , biru = 0] = await page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(await (await fetch(data)).blob())
    const konteks = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!
    konteks.drawImage(bitmap, 0, 0)
    return [...konteks.getImageData(bitmap.width / 2, bitmap.height / 2, 1, 1).data]
  }, `data:image/png;base64,${gambar.toString('base64')}`)
  expect(merah - biru).toBeGreaterThan(60)
  expect(galat).toEqual([])
})
