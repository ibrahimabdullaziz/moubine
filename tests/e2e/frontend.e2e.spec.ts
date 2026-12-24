import { expect, test } from '@playwright/test'

test('home page renders the institute name', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Moubine Institut/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Moubine Institut')
})

test.describe('languages', () => {
  test('each language has its own URL, lang and direction', async ({ page }) => {
    for (const [path, lang, dir, title] of [
      ['/', 'fr', 'ltr', 'Moubine Institut'],
      ['/ar', 'ar', 'rtl', 'مُبِين'],
      ['/en', 'en', 'ltr', 'Moubine Institut'],
    ] as const) {
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('html')).toHaveAttribute('dir', dir)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    }
  })

  test('the switcher moves between the three versions of the page', async ({ page }) => {
    await page.goto('/')
    await page
      .getByRole('navigation', { name: 'Langue du site' })
      .getByRole('link', { name: 'العربية' })
      .click()
    await expect(page).toHaveURL(/\/ar$/)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

    await page
      .getByRole('navigation', { name: 'لغة الموقع' })
      .getByRole('link', { name: 'English' })
      .click()
    await expect(page).toHaveURL(/\/en$/)

    await page
      .getByRole('navigation', { name: 'Site language' })
      .getByRole('link', { name: 'Français' })
      .click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  })

  test('declares every published language with hreflang and x-default on French', async ({
    page,
  }) => {
    await page.goto('/ar')
    const hreflangs = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('hreflang')))
    expect(hreflangs.sort()).toEqual(['ar', 'en', 'fr', 'x-default'])
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/ar$/)
  })

  test('an unknown path is a real 404 in every language', async ({ request }) => {
    for (const path of ['/page-inexistante', '/ar/page-inexistante', '/en/page-inexistante']) {
      const response = await request.get(path)
      expect(response.status(), path).toBe(404)
    }
  })

  test('/fr is not a second copy of the home page', async ({ request }) => {
    const response = await request.get('/fr', { maxRedirects: 0 })
    expect([307, 308]).toContain(response.status())
    expect(new URL(response.headers().location!, 'http://x').pathname).toBe('/')
  })
})

test.describe('an Arabic-speaking visitor on the French site', () => {
  test.use({ locale: 'ar-EG', extraHTTPHeaders: { 'Accept-Language': 'ar-EG,ar;q=0.9' } })

  test('is not redirected', async ({ request }) => {
    const response = await request.get('/', { maxRedirects: 0 })
    expect(response.status()).toBe(200)
  })

  test('sees a closable suggestion in Arabic, which stays closed', async ({ page }) => {
    await page.goto('/')
    const bar = page.getByRole('complementary', { name: 'هذه الصفحة متاحة بالعربية.' })
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link', { name: 'اقرأها بالعربية' })).toHaveAttribute('href', '/ar')

    await bar.getByRole('button', { name: 'إغلاق' }).click()
    await expect(bar).toBeHidden()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(bar).toBeHidden()
  })

  test('sees no suggestion on the Arabic page', async ({ page }) => {
    await page.goto('/ar')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('complementary')).toHaveCount(0)
  })
})
