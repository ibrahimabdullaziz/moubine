import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

import { userData } from '../helpers/userData'

let payload: Payload

describe('Payload on PostgreSQL', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    await payload.destroy()
  })

  it('stores users with UUID ids', async () => {
    const email = `int-${Date.now()}@example.com`
    const user = await payload.create({
      collection: 'users',
      data: userData({ email, name: 'Int Test', password: 'int-test-password-123' }),
    })
    try {
      expect(user.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    } finally {
      // On an empty database this user is the first one, so it became owner and was audited.
      await payload.db.deleteMany({
        collection: 'audit-log',
        where: { entityId: { equals: user.id } },
      })
      await payload.db.deleteOne({ collection: 'users', where: { id: { equals: user.id } } })
    }
  })
})
