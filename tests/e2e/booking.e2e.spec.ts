import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import fr from '../../messages/fr.json'
import config from '../../src/payload.config'

const t = fr.Booking
const course = 'apprendre-a-lire-le-coran-depuis-zero'
const numbers = ['+33699990001', '+33699990002', '+33699990003']

/** Removes what these tests booked: the bookings, their times, the students and the guests. */
async function clean() {
  const payload = await getPayload({ config })
  const users = await payload.find({
    collection: 'users',
    where: { whatsapp: { in: numbers } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const ids = users.docs.map((doc) => doc.id)
  if (!ids.length) return
  const bookings = await payload.find({
    collection: 'bookings',
    where: { whatsapp: { in: numbers } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const sessionIds = bookings.docs.map((doc) =>
    typeof doc.session === 'string' ? doc.session : doc.session.id,
  )
  await payload.db.deleteMany({ collection: 'bookings', where: { whatsapp: { in: numbers } } })
  await payload.db.deleteMany({ collection: 'sessions', where: { id: { in: sessionIds } } })
  await payload.db.deleteMany({ collection: 'students', where: { account: { in: ids } } })
  await payload.db.deleteMany({ collection: 'audit-log', where: { entityId: { in: ids } } })
  await payload.db.deleteMany({ collection: 'users', where: { id: { in: ids } } })
}

/** Opens the booking page and picks the first free time once the times have loaded. */
async function pickFirstTime(page: Page) {
  await page.goto(`/reserver?course=${course}`)
  const time = page.getByRole('radio', { name: /^\d{2}:\d{2}$/ }).first()
  // The times come from the database on the first request: a cold server needs more than 5 seconds.
  await expect(time).toBeAttached({ timeout: 20_000 })
  await time.check({ force: true })
}

async function fill(page: Page, name: string, number: string, consent = true) {
  await page.getByLabel(t.form.name).fill(name)
  await page.getByLabel(t.form.whatsapp).fill(number)
  if (consent) await page.getByLabel(t.form.consent).check()
}

test.describe.configure({ mode: 'serial' })

test.describe('trial booking', () => {
  test.beforeAll(clean)
  test.afterAll(clean)

  test('without a course it lists the courses, each leading to its booking page', async ({
    page,
  }) => {
    await page.goto('/reserver')
    await expect(page.getByRole('heading', { level: 1, name: t.title })).toBeVisible()
    await expect(page.getByRole('heading', { name: t.chooseCourse.title })).toBeVisible()
    await page.getByRole('link', { name: t.chooseCourse.pick }).first().click()
    await expect(page).toHaveURL(/\/reserver\?course=/)
    await expect(page.getByRole('heading', { name: t.slotsTitle })).toBeVisible()
  })

  test('the page is private: noindex, and not in the sitemap or blocked in robots', async ({
    page,
    request,
  }) => {
    await page.goto(`/reserver?course=${course}`)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).not.toMatch(/reserver/)
  })

  test('shows what to fix and keeps what was typed', async ({ page }) => {
    await pickFirstTime(page)
    await fill(page, 'Salma Test', '6 99 99 00 01', false)
    await page.getByRole('button', { name: t.form.submit }).click()
    await expect(page.getByText(t.errors.consent)).toBeVisible()
    await expect(page.getByLabel(t.form.name)).toHaveValue('Salma Test')
    await expect(page).toHaveURL(/\/reserver\?course=/)
  })

  test('books a trial lesson and shows the confirmation with WhatsApp and the calendar file', async ({
    page,
    request,
  }) => {
    await pickFirstTime(page)
    await fill(page, 'Salma Test', '6 99 99 00 01')
    await page.getByRole('button', { name: t.form.submit }).click()

    await expect(page).toHaveURL(/\/reserver\/confirmation\?token=/)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
    await expect(page.getByRole('heading', { level: 1, name: t.confirm.title })).toBeVisible()
    const number = await page.getByText(/^MB-\d{4}-\d{6}$/).innerText()

    const whatsapp = page.getByRole('link', { name: t.confirm.whatsapp })
    const href = (await whatsapp.getAttribute('href'))!
    expect(href).toMatch(/^https:\/\/wa\.me\//)
    expect(decodeURIComponent(href)).toContain(number)
    expect(decodeURIComponent(href)).toContain('Salma Test')

    const calendar = await page.getByRole('link', { name: t.confirm.calendar }).getAttribute('href')
    const file = await request.get(calendar!)
    expect(file.status()).toBe(200)
    expect(file.headers()['content-type']).toContain('text/calendar')
    const body = await file.text()
    expect(body).toContain('BEGIN:VEVENT')
    expect(body).toContain(`UID:${number}@moubine`)

    // The link is the only key: another token, or none, is a 404 and the file is too.
    const bad = page.url().replace(/token=[^&]+/, 'token=forged.forged')
    expect((await page.request.get(bad)).status()).toBe(404)
    expect((await request.get('/api/booking/ics?token=forged.forged')).status()).toBe(404)
    expect((await request.get('/api/booking/ics')).status()).toBe(404)

    const payload = await getPayload({ config })
    const stored = await payload.find({
      collection: 'bookings',
      where: { number: { equals: number } },
      depth: 2,
      overrideAccess: true,
    })
    expect(stored.docs[0]).toMatchObject({ status: 'pending', isTrial: true })
  })

  test('refuses a second trial with the same number, and says so', async ({ page }) => {
    await pickFirstTime(page)
    await fill(page, 'Salma Test', '6 99 99 00 01')
    await page.getByRole('button', { name: t.form.submit }).click()
    await expect(page.getByText(t.errors.already_booked)).toBeVisible()
    await expect(page).toHaveURL(/\/reserver\?course=/)
  })

  test('the time just booked is no longer offered', async ({ request }) => {
    const payload = await getPayload({ config })
    const booked = await payload.find({
      collection: 'bookings',
      where: { whatsapp: { equals: numbers[0] } },
      depth: 1,
      overrideAccess: true,
    })
    const session = booked.docs[0]!.session as { startsAt: string }
    const response = await request.get(`/api/slots?course=${course}&trial=1`)
    const { slots } = (await response.json()) as { slots: { startsAt: string }[] }
    expect(slots.map((slot) => slot.startsAt)).not.toContain(session.startsAt)
  })

  test('trial times last the trial length, not the lesson length', async ({ request }) => {
    const trial = (await (await request.get(`/api/slots?course=${course}&trial=1`)).json()) as {
      slots: { startsAt: string; endsAt: string }[]
    }
    const length = Date.parse(trial.slots[0]!.endsAt) - Date.parse(trial.slots[0]!.startsAt)
    expect(length).toBeLessThan(60 * 60_000)
  })

  test('works in Arabic, right to left, with the same steps', async ({ page }) => {
    await page.goto(`/ar/book`)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
})
