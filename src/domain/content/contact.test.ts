import { describe, expect, it } from 'vitest'

import { cleanFrom, isContactRateLimited, isHoneypotFilled, oneLine, parseContact } from './contact'

const valid = { name: 'Amina', email: 'Amina@Example.com ', message: 'Bonjour, une question.' }

describe('parseContact', () => {
  it('accepts a good message and tidies the address', () => {
    const result = parseContact(valid)
    expect(result).toEqual({
      ok: true,
      data: { name: 'Amina', email: 'amina@example.com', message: 'Bonjour, une question.' },
    })
  })

  it('names every field that is wrong, not only the first', () => {
    const result = parseContact({ name: ' ', email: 'not-an-email', message: 'court' })
    expect(result).toEqual({ ok: false, errors: { name: true, email: true, message: true } })
  })

  it('refuses a message that is far too long', () => {
    expect(parseContact({ ...valid, message: 'a'.repeat(3001) }).ok).toBe(false)
  })

  it('treats missing fields as empty', () => {
    expect(parseContact({}).ok).toBe(false)
  })
})

describe('isHoneypotFilled', () => {
  it('is true only when something was typed', () => {
    expect(isHoneypotFilled('http://spam')).toBe(true)
    expect(isHoneypotFilled('')).toBe(false)
    expect(isHoneypotFilled('   ')).toBe(false)
    expect(isHoneypotFilled(undefined)).toBe(false)
  })
})

describe('isContactRateLimited', () => {
  it('allows a few messages from one address', () => {
    expect(isContactRateLimited({ sameEmail: 2, all: 2 })).toBe(false)
  })
  it('stops the fourth from the same address', () => {
    expect(isContactRateLimited({ sameEmail: 3, all: 3 })).toBe(true)
  })
  it('stops a flood from many addresses', () => {
    expect(isContactRateLimited({ sameEmail: 0, all: 30 })).toBe(true)
  })
})

describe('oneLine and cleanFrom', () => {
  it('removes line breaks, so a name cannot add an e-mail header', () => {
    expect(oneLine('Amina\r\nBcc: x@y.z')).toBe('Amina Bcc: x@y.z')
  })
  it('keeps a page name, without markup or links', () => {
    expect(cleanFrom('Cours <b>Tajwid</b> https://evil.test')).toBe('Cours bTajwid/b')
  })
  it('is empty when there is nothing', () => {
    expect(cleanFrom(null)).toBe('')
    expect(cleanFrom('   ')).toBe('')
  })
  it('is bounded', () => {
    expect(cleanFrom('a'.repeat(300))).toHaveLength(80)
  })
})
