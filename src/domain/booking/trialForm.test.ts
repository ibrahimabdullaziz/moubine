import { describe, expect, it } from 'vitest'

import { buildIcs } from './ics'
import { makeConfirmToken, readConfirmToken } from './confirmToken'
import { parseTrialRequest } from './trialForm'

const good = {
  course: 'coran-debutant',
  teacher: 'amina',
  slot: '2027-02-01T17:00:00.000Z',
  name: ' Sara ',
  whatsapp: '+33 6 12 34 56 78',
  timeZone: 'Europe/Paris',
  requestKey: '0b5f2e2c-3d4a-4c1e-9a55-0d5c1e2f3a4b',
  consent: 'on',
}

describe('parseTrialRequest', () => {
  it('accepts a complete form and normalises the number', () => {
    const parsed = parseTrialRequest(good)
    expect(parsed.ok && parsed.value.whatsapp).toBe('+33612345678')
    expect(parsed.ok && parsed.value.name).toBe('Sara')
    expect(parsed.ok && parsed.value.slot.toISOString()).toBe('2027-02-01T17:00:00.000Z')
  })

  it.each([
    ['name', { name: '  ' }],
    ['whatsapp', { whatsapp: '0612345678' }],
    ['slot', { slot: 'tomorrow' }],
    ['slot', { teacher: '' }],
    ['consent', { consent: undefined }],
    ['course', { requestKey: 'short' }],
  ])('refuses a bad %s', (field, change) => {
    const parsed = parseTrialRequest({ ...good, ...change })
    expect(parsed.ok).toBe(false)
    expect(!parsed.ok && Object.keys(parsed.errors)).toContain(field)
  })

  it('falls back to Paris for an unknown time zone', () => {
    const parsed = parseTrialRequest({ ...good, timeZone: 'Mars/Base' })
    expect(parsed.ok && parsed.value.timeZone).toBe('Europe/Paris')
  })
})

describe('confirmation token', () => {
  const now = new Date('2027-02-01T10:00:00Z')
  const secret = 'a-long-enough-secret-for-tests-0123456789'

  it('round-trips, expires, and rejects forgeries', () => {
    const token = makeConfirmToken('MB-2027-000001', secret, now)
    expect(readConfirmToken(token, secret, now)).toBe('MB-2027-000001')
    expect(readConfirmToken(token, secret, new Date('2027-03-15T00:00:00Z'))).toBeNull()
    expect(readConfirmToken(token, 'another-secret-another-secret-00000', now)).toBeNull()
    const [payload] = token.split('.')
    expect(readConfirmToken(`${payload}.forged`, secret, now)).toBeNull()
    expect(readConfirmToken(null, secret, now)).toBeNull()
  })
})

describe('buildIcs', () => {
  it('writes one UTC event with CRLF lines, escaped text and folded long lines', () => {
    const ics = buildIcs({
      uid: 'MB-2027-000001',
      startsAt: new Date('2027-02-01T17:00:00Z'),
      endsAt: new Date('2027-02-01T17:30:00Z'),
      summary: 'Cours, essai; Moubine',
      description: 'x'.repeat(200),
      now: new Date('2027-01-30T08:00:00Z'),
    })
    expect(ics).toContain('DTSTART:20270201T170000Z')
    expect(ics).toContain('DTEND:20270201T173000Z')
    expect(ics).toContain('SUMMARY:Cours\\, essai\\; Moubine')
    expect(ics.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })
})
