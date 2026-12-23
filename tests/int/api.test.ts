import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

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
      data: { email, password: 'int-test-password-123' },
    })
    try {
      expect(user.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    } finally {
      await payload.delete({ collection: 'users', id: user.id })
    }
  })
})
