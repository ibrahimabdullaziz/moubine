import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import { globalTag } from './tags'

import type { Locale } from '@/i18n/locales'
import { siteRead } from '@/i18n/payload'

/**
 * The reply hours and reply time shown on the contact page: localized settings, so they are read
 * per language. Cleared with the same `settings` tag as the number (see getPublicSettings).
 */
export async function getSettingsTexts(locale: Locale) {
  return unstable_cache(
    async () => {
      const payload = await getPayload({ config })
      const settings = await payload.findGlobal({
        slug: 'settings',
        ...siteRead(locale),
        depth: 0,
      })
      return {
        hours: settings.whatsappHours?.trim() || null,
        replyTime: settings.replyTime?.trim() || null,
      }
    },
    ['settings-texts', locale],
    { tags: [globalTag('settings')] },
  )()
}
