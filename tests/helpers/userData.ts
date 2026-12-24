import type { User } from '../../src/payload-types'

type NewUser = Pick<User, 'email' | 'name'> &
  Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'collection'>>

/**
 * Data for payload.create({ collection: 'users' }) in tests. The generated types mark fields
 * with a default as required, so this fills in the defaults the collection would apply.
 */
export function userData(user: NewUser & { password: string }) {
  return {
    role: 'customer',
    status: 'active',
    preferredLanguage: 'fr',
    timezone: 'Europe/Paris',
    _verified: true,
    ...user,
  } satisfies Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'collection'> & { password: string }
}
