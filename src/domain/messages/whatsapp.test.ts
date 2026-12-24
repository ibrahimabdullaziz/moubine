import { describe, expect, it } from 'vitest'

import { buildWhatsAppUrl } from './whatsapp'

describe('buildWhatsAppUrl', () => {
  it('drops the + and encodes the filled message', () => {
    expect(
      buildWhatsAppUrl('+33612345678', 'Bonjour, cours du {date} à {time}. Réf. {ref}', {
        date: 'mardi 12 janvier',
        time: '17:30',
        ref: 'MB-2027-000123',
      }),
    ).toBe(
      'https://wa.me/33612345678?text=' +
        encodeURIComponent('Bonjour, cours du mardi 12 janvier à 17:30. Réf. MB-2027-000123'),
    )
  })

  it('encodes Arabic text and line breaks', () => {
    const url = buildWhatsAppUrl('+201001234567', 'السلام عليكم\nموعدي {time}', { time: '18:30' })
    expect(decodeURIComponent(url.split('?text=')[1]!)).toBe('السلام عليكم\nموعدي 18:30')
  })

  it('keeps a placeholder without a value visible', () => {
    expect(buildWhatsAppUrl('+33612345678', 'Réf. {ref}')).toContain(encodeURIComponent('{ref}'))
  })

  it('opens the contact picker when no number is set, and has no text param when empty', () => {
    expect(buildWhatsAppUrl(null, 'Bonjour')).toBe('https://wa.me/?text=Bonjour')
    expect(buildWhatsAppUrl('+33612345678')).toBe('https://wa.me/33612345678')
  })

  it('refuses a number that is not E.164', () => {
    expect(() => buildWhatsAppUrl('0612345678', 'x')).toThrow()
  })
})
