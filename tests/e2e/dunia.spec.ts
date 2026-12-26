import { expect, type Page, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import type { EngineBridge } from '../../packages/engine/src/bridge.ts'

type Jendela = Window & { engine: EngineBridge; dunia: { getState(): { tahap: string; kamera: { pose: { x: number; z: number; mode: string }; jarakKaabah: number } | null } } }

const WAKTU = encodeURIComponent('2026-12-20T15:30:00+03:00')

async function masuk(page: Page, hash = '') {
  const galat: string[] = []
  page.on('pageerror', (e) => galat.push(e.message))
  page.on('console', (m) => m.type() === 'error' && galat.push(m.text()))
  await page.addInitScript(() => localStorage.setItem('makkah', '{"pernahDatang":true}'))
  await page.goto(`/?harness=1&kualitas=sedang&waktu=${WAKTU}${hash}`)
  await siap(page)
  return galat
}
const siap = (page: Page) => page.waitForFunction(() => (window as unknown as Jendela).dunia?.getState().tahap === 'siap', null, { timeout: 60_000 })
const pose = (page: Page) => page.evaluate(() => (window as unknown as Jendela).dunia.getState().kamera!)
const frame = (page: Page) => page.evaluate(() => (window as unknown as Jendela).engine.statistik().frameDigambar)

test.describe.configure({ timeout: 120_000 })

test('dunia tampil tanpa galat, dan berhenti menggambar saat diam (AC-13.3)', async ({ page }) => {
  const galat = await masuk(page)
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.waitForTimeout(3000)
  const awal = await frame(page)
  await page.waitForTimeout(2000)
  expect(await frame(page)).toBe(awal)
  expect(galat).toEqual([])
})

test('berjalan, terbang, dan kembali hanya dengan papan ketik (AC-15.4)', async ({ page }) => {
  await masuk(page)
  const awal = await pose(page)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(2500)
  await page.keyboard.up('KeyW')
  await expect.poll(async () => (await pose(page)).jarakKaabah).toBeLessThan(awal.jarakKaabah - 2)

  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Naik' }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await pose(page)).pose.mode).toBe('terbang')
  await page.getByRole('button', { name: "Ke Ka'bah" }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await pose(page)).pose.mode, { timeout: 10_000 }).toBe('jalan')
  await expect.poll(async () => (await pose(page)).jarakKaabah, { timeout: 10_000 }).toBeLessThan(45)
})

test('mengetuk lantai berjalan ke sana, dan tiang menahan badan', async ({ page }) => {
  await masuk(page)
  const awal = await pose(page)
  await page.mouse.click(640, 640)
  await page.waitForTimeout(3500)
  const kini = await pose(page)
  expect(Math.hypot(kini.pose.x - awal.pose.x, kini.pose.z - awal.pose.z)).toBeGreaterThan(1)
  // Mencoba menembus Ka'bah dari depan pintu.
  await page.evaluate(() => (window as unknown as Jendela).engine.perintah({ jenis: 'pindah', seketika: true, pose: { x: 12, y: 1.6, z: -2, arah: 260, sudut: 0, mode: 'jalan' } }))
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(4000)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
  expect((await pose(page)).jarakKaabah).toBeGreaterThan(4.8)
})

test('panel tempat: cari, pilih, tutup dengan Escape, fokus kembali', async ({ page }) => {
  await masuk(page)
  const tombol = page.getByRole('button', { name: 'Tempat', exact: true })
  await tombol.click()
  await page.getByRole('searchbox', { name: 'Cari tempat' }).fill('arafat')
  await expect(page.getByRole('dialog').getByRole('listitem').first()).toContainText('Arafah')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await pose(page)).jarakKaabah, { timeout: 15_000 }).toBeGreaterThan(15_000)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(tombol).toBeFocused()
})

test('waktu: memilih magrib mengubah jam dunia', async ({ page }) => {
  await masuk(page)
  await page.getByRole('button', { name: /Waktu di Makkah/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Magrib/ }).click()
  await expect(page.getByRole('dialog').getByText('17.43').first()).toBeVisible()
  await page.getByRole('slider', { name: 'Jam di Makkah' }).press('ArrowRight')
  await expect(page.locator('.garis-hari-jam')).toHaveText('17.44')
})

test('tautan dengan posisi membuka pose yang sama (AC-15.1)', async ({ page }) => {
  await masuk(page, '#@39.8277354,21.4219749,1.60,310.00,5.00,jalan')
  const { pose: p } = await pose(page)
  expect(Math.abs(p.x - 161)).toBeLessThan(3)
  expect(p.mode).toBe('jalan')
})

test('GPU yang hilang dibangun ulang di tempat yang sama (AC-13.2)', async ({ page }) => {
  await masuk(page)
  await page.evaluate(() => (window as unknown as Jendela).engine.perintah({ jenis: 'pindah', seketika: true, pose: { x: 20, y: 1.6, z: 25, arah: 320, sudut: 5, mode: 'jalan' } }))
  await page.waitForTimeout(600)
  await page.evaluate(() => {
    const w = window as unknown as Jendela & { lama: EngineBridge }
    w.lama = w.engine
    w.engine.perintah({ jenis: 'ujiHilang' })
  })
  await page.waitForFunction(() => {
    const w = window as unknown as Jendela & { lama: EngineBridge }
    return w.engine !== w.lama && w.engine.statistik().frameDigambar > 3
  }, null, { timeout: 15_000 })
  await expect(page.locator('canvas')).toHaveCount(1)
  expect((await pose(page)).pose.x).toBeCloseTo(20, 0)
})

test('koneksi putus di tengah jalan: dunia tetap ada dan pulih sendiri (AC-14.4)', async ({ page, context }) => {
  await masuk(page)
  await context.setOffline(true)
  await page.evaluate(() => (window as unknown as Jendela).engine.perintah({ jenis: 'pindah', seketika: true, pose: { x: 6300, y: 700, z: 2600, arah: 20, sudut: -25, mode: 'terbang' } }))
  await expect(page.getByText(/Koneksi terputus/)).toBeVisible({ timeout: 15_000 })
  await context.setOffline(false)
  await expect(page.getByText(/Koneksi terputus/)).toHaveCount(0, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => (window as unknown as Jendela).engine.statistik().petakTertunda), { timeout: 30_000 }).toBe(0)
})

test('tanpa WebGPU dan WebGL tersedia tur gambar (AC-39.4)', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: undefined })
    const asli = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, jenis: string, ...a: unknown[]) {
      return jenis.startsWith('webgl') ? null : (asli as (...b: unknown[]) => unknown).call(this, jenis, ...a)
    } as typeof asli
  })
  await page.goto('/')
  await expect(page.getByText(/belum bisa menampilkan dunia 3D/)).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.tur-diam img')).toHaveCount(8)
})

test('halaman akurasi memuat angka apa adanya (AC-12.4)', async ({ page }) => {
  await page.goto('/akurasi')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Seberapa akurat dunia ini?')
  await expect(page.getByRole('row', { name: /Ka'bah, tinggi/ })).toContainText('13,1 m')
  await expect(page.getByRole('row', { name: /^C / })).toContainText('162.')
})

test.describe('aksesibilitas WCAG 2.2 AA (AC-39.5)', () => {
  const periksa = async (page: Page) => {
    // Panel muncul dengan memudar, dan kontras diukur dari warna akhirnya.
    await page.waitForTimeout(500)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  }

  test('dunia dan semua panelnya', async ({ page }) => {
    await masuk(page)
    // Layar muat memudar dulu; warnanya di tengah jalan bukan warna akhirnya.
    await expect(page.locator('.muat')).toHaveCount(0)
    await periksa(page)
    for (const nama of ['Tempat', /Waktu di Makkah/, 'Setelan']) {
      await page.getByRole('button', { name: nama, exact: typeof nama === 'string' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await periksa(page)
      await page.keyboard.press('Escape')
    }
  })

  for (const alamat of ['/atribusi', '/akurasi']) {
    test(`halaman ${alamat}`, async ({ page }) => {
      await page.goto(alamat)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await periksa(page)
    })
  }
})
