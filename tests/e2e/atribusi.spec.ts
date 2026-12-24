import { expect, test } from '@playwright/test'

test('kredit di sudut layar membuka atribusi lengkap', async ({ page }) => {
  await page.goto('/')
  const kredit = page.getByRole('link', { name: /^Data:/ })
  await expect(kredit).toContainText('© OpenStreetMap contributors')
  await expect(kredit).toContainText('Copernicus WorldDEM-30')
  await kredit.click()

  await expect(page).toHaveURL('/atribusi')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sumber data dan lisensi')
  // Kalimat persis Pasal 6(b) dan 6(c) lisensi Copernicus WorldDEM-30.
  await expect(
    page.getByText(
      'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved',
    ),
  ).toBeVisible()
  await expect(page.getByText('do not incur any liability for any use of the Copernicus WorldDEM-30')).toBeVisible()
  await expect(page.locator('a[href="https://www.openstreetmap.org/copyright"]').first()).toBeVisible()
  await expect(page.getByText('Google Photorealistic 3D Tiles')).toHaveCount(0)
})
