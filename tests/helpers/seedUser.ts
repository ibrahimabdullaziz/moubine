import { getPayload } from 'payload'

import type { Role } from '../../src/access'
import config from '../../src/payload.config'
import { userData } from './userData'

export interface TestUser {
  email: string
  password: string
  name: string
  role: Role
}

const password = 'e2e-test-password-123'

export const testUsers = {
  owner: { email: 'e2e-owner@example.com', password, name: 'E2E Owner', role: 'owner' },
  teacher: { email: 'e2e-teacher@example.com', password, name: 'E2E Teacher', role: 'teacher' },
  customer: { email: 'e2e-customer@example.com', password, name: 'E2E Customer', role: 'customer' },
} satisfies Record<string, TestUser>

/** The admin user the older e2e tests log in with. */
export const testUser = testUsers.owner

const emails = Object.values(testUsers).map((user) => user.email)

export async function seedTestUsers(): Promise<void> {
  const payload = await getPayload({ config })
  await cleanupTestUsers()
  for (const user of Object.values(testUsers)) {
    await payload.create({ collection: 'users', data: userData(user) })
  }
}

/** Deletes straight in the database: the "keep an owner" hook would refuse the last owner. */
export async function cleanupTestUsers(): Promise<void> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { in: emails } },
    depth: 0,
    limit: emails.length,
  })
  const ids = docs.map((doc) => doc.id)
  if (ids.length) {
    await payload.db.deleteMany({ collection: 'audit-log', where: { entityId: { in: ids } } })
  }
  await payload.db.deleteMany({ collection: 'users', where: { email: { in: emails } } })
}

export const seedTestUser = seedTestUsers
export const cleanupTestUser = cleanupTestUsers
