import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

/**
 * The institute's public settings from the admin panel, read once per request or build.
 * Only fields any visitor may see: the bank details are not read here.
 */
export const getPublicSettings = cache(async () => {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  return {
    whatsappNumber: settings.whatsappNumber || null,
    sessionMinutes: settings.booking?.sessionMinutes ?? null,
    rescheduleNoticeHours: settings.booking?.rescheduleNoticeHours ?? null,
  }
})
