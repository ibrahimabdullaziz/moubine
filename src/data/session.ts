import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import type { User } from '@/payload-types'

/**
 * The person signed in on this request, or null. Reads the cookie, so any page that calls it
 * renders per request and is never part of the static public site. A suspended account counts
 * as signed out.
 */
export async function getSessionUser(): Promise<User | null> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'users' || user.status === 'suspended') return null
  return user as User
}
