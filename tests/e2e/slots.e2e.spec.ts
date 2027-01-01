import { expect, test } from '@playwright/test'

const course = 'apprendre-a-lire-le-coran-depuis-zero'

test.describe('GET /api/slots', () => {
  test('answers with future times in order, each with the teacher’s page slug and nothing else', async ({
    request,
  }) => {
    const response = await request.get(`/api/slots?course=${course}`)
    expect(response.status()).toBe(200)
    expect(response.headers()['cache-control']).toContain('max-age=5')
    const { slots } = (await response.json()) as {
      slots: { startsAt: string; endsAt: string; teacher: string }[]
    }
    expect(slots.length).toBeGreaterThan(0)
    const now = Date.now()
    for (const slot of slots) {
      expect(Object.keys(slot).sort()).toEqual(['endsAt', 'startsAt', 'teacher'])
      expect(Date.parse(slot.startsAt)).toBeGreaterThan(now)
      expect(Date.parse(slot.endsAt) - Date.parse(slot.startsAt)).toBe(60 * 60_000)
    }
    expect(slots.map((slot) => slot.startsAt)).toEqual(
      [...slots.map((slot) => slot.startsAt)].sort(),
    )
  })

  test('stops at 31 days, and refuses a missing course, bad dates and an unknown course', async ({
    request,
  }) => {
    const long = await request.get(`/api/slots?course=${course}&from=2027-01-01&to=2029-01-01`)
    const { slots } = (await long.json()) as { slots: { startsAt: string }[] }
    const last = Date.parse(slots.at(-1)!.startsAt)
    expect(last - Date.now()).toBeLessThan(31 * 24 * 3600_000)

    expect((await request.get('/api/slots')).status()).toBe(400)
    expect((await request.get(`/api/slots?course=${course}&from=soon`)).status()).toBe(400)
    expect((await request.get('/api/slots?course=no-such-course')).status()).toBe(404)
  })
})
