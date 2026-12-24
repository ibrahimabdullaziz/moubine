import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { siteRead } from '@/i18n/payload'
import config from '@/payload.config'

let payload: Payload

describe('public site reads', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    await payload.destroy()
  })

  it('never shows French in place of a missing translation', async () => {
    const image = await sharp({
      create: { width: 10, height: 10, channels: 3, background: '#000' },
    })
      .png()
      .toBuffer()
    const media = await payload.create({
      collection: 'media',
      locale: 'fr',
      data: { alt: 'Une page du Coran' },
      file: {
        data: image,
        mimetype: 'image/png',
        name: `l10n-${Date.now()}.png`,
        size: image.length,
      },
    })
    try {
      await payload.update({
        collection: 'media',
        id: media.id,
        locale: 'ar',
        data: { alt: 'صفحة من المصحف' },
      })

      const read = (locale: 'fr' | 'ar' | 'en') =>
        payload.findByID({ collection: 'media', id: media.id, ...siteRead(locale) })

      expect((await read('fr')).alt).toBe('Une page du Coran')
      expect((await read('ar')).alt).toBe('صفحة من المصحف')
      // English was never written: empty, not the French text.
      expect((await read('en')).alt ?? null).toBeNull()

      // The panel keeps its French fallback, so this is the site helper at work.
      const panel = await payload.findByID({ collection: 'media', id: media.id, locale: 'en' })
      expect(panel.alt).toBe('Une page du Coran')
    } finally {
      await payload.delete({ collection: 'media', id: media.id })
    }
  })
})
