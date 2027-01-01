import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import { cache } from 'react'

import { globalTag } from './tags'

/**
 * The institute's public settings from the admin panel. Only fields any visitor may see: the
 * bank details are not read here. Cached under the `settings` tag, which the global's afterChange
 * hook clears: the static pages pick up a new WhatsApp number on their next visit.
 */
export const getPublicSettings = cache(
  unstable_cache(
    async () => {
      const payload = await getPayload({ config })
      const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
      return {
        whatsappNumber: settings.whatsappNumber || null,
        social: Object.values(settings.social ?? {}).filter((url): url is string => Boolean(url)),
        sessionMinutes: settings.booking?.sessionMinutes ?? null,
        rescheduleNoticeHours: settings.booking?.rescheduleNoticeHours ?? null,
        trialEnabled: settings.booking?.trialEnabled ?? true,
        familyDiscount: {
          enabled: Boolean(settings.pricing?.familyDiscountEnabled),
          percent: settings.pricing?.familyDiscountPercent ?? 0,
          from: settings.pricing?.familyDiscountFrom ?? 2,
        },
      }
    },
    ['public-settings'],
    { tags: [globalTag('settings')] },
  ),
)
