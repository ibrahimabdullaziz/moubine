import { describe, expect, it } from 'vitest'

import { createLimiter, parseRegistration, parseStudent, passwordProblem } from './account'

describe('passwordProblem', () => {
  it('refuses short, common and e-mail passwords, accepts a good one', () => {
    expect(passwordProblem('short1')).toBe('short')
    expect(passwordProblem('azertyuiop')).toBe('common')
    expect(passwordProblem('aaaaabbbbb')).toBe('common')
    expect(passwordProblem('Me@Example.com', 'me@example.com')).toBe('email')
    expect(passwordProblem('le-thé-à-la-menthe-42')).toBeNull()
  })
})

const good = {
  name: ' Amal ',
  email: ' Amal@Example.com ',
  password: 'le-thé-à-la-menthe-42',
  whatsapp: '+33 6 00 00 00 00',
  adult: 'on',
  consent: 'on',
}

describe('parseRegistration', () => {
  it('cleans the values and keeps marketing off unless ticked', () => {
    const result = parseRegistration(good)
    expect(result).toEqual({
      ok: true,
      value: {
        name: 'Amal',
        email: 'amal@example.com',
        password: good.password,
        whatsapp: '+33600000000',
        marketing: false,
      },
    })
    expect(parseRegistration({ ...good, marketing: 'on' })).toMatchObject({
      value: { marketing: true },
    })
  })

  it('names each wrong field, and needs both statements', () => {
    const result = parseRegistration({
      ...good,
      email: 'x',
      whatsapp: '0600000000',
      adult: '',
      consent: '',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(['adult', 'consent', 'email', 'whatsapp'])
    }
  })
})

describe('parseStudent', () => {
  it('keeps a child to a call name and a birth year, with the guardian statement', () => {
    expect(
      parseStudent({ displayName: 'Yanis', who: 'child', birthYear: '2016', guardian: 'on' }, 2027),
    ).toMatchObject({ ok: true, value: { isChild: true, birthYear: 2016 } })
    const refused = parseStudent({ displayName: 'Yanis', who: 'child', birthYear: '1990' }, 2027)
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(Object.keys(refused.errors).sort()).toEqual(['birthYear', 'guardian'])
  })

  it('needs no birth year for an adult and drops an unknown level', () => {
    expect(parseStudent({ displayName: 'Amal', who: 'self', level: 'wizard' }, 2027)).toMatchObject(
      {
        ok: true,
        value: { isChild: false, birthYear: null, level: null },
      },
    )
  })
})

describe('createLimiter', () => {
  it('allows max tries in the window, then again once they are old', () => {
    const limiter = createLimiter(2, 1000)
    expect(limiter.allow('a', 0)).toBe(true)
    expect(limiter.allow('a', 10)).toBe(true)
    expect(limiter.allow('a', 20)).toBe(false)
    expect(limiter.allow('b', 20)).toBe(true)
    expect(limiter.allow('a', 1500)).toBe(true)
  })
})
