import { describe, expect, it } from 'vitest'

import { EnvError, parseEnv, R2_KEYS } from './env.schema'

const valid = {
  DATABASE_URL: 'postgres://moubine:moubine@localhost:5432/moubine',
  PAYLOAD_SECRET: 'x'.repeat(32),
  NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  EMAIL_FROM: 'contact@example.com',
}

const r2 = {
  R2_ACCOUNT_ID: 'account',
  R2_ACCESS_KEY_ID: 'key',
  R2_SECRET_ACCESS_KEY: 'secret',
  R2_PUBLIC_BUCKET: 'moubine-public',
  R2_PRIVATE_BUCKET: 'moubine-private',
  NEXT_PUBLIC_MEDIA_URL: 'https://media.example.com',
}

function problemsFor(source: Record<string, string | undefined>): string[] {
  try {
    parseEnv(source)
  } catch (error) {
    if (error instanceof EnvError) return error.problems
    throw error
  }
  throw new Error('expected parseEnv to throw')
}

describe('parseEnv', () => {
  it('accepts the required values and leaves later-plan values optional', () => {
    const env = parseEnv(valid)
    expect(env.DATABASE_URL).toBe(valid.DATABASE_URL)
    expect(env.R2_ACCOUNT_ID).toBeUndefined()
  })

  it.each(Object.keys(valid))('names %s when it is missing', (key) => {
    const problems = problemsFor({ ...valid, [key]: undefined })
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatch(new RegExp(`^${key} `))
  })

  it('treats a blank value copied from .env.example as missing', () => {
    expect(problemsFor({ ...valid, DATABASE_URL: '' })).toEqual(['DATABASE_URL is missing'])
  })

  it('rejects a short PAYLOAD_SECRET', () => {
    expect(problemsFor({ ...valid, PAYLOAD_SECRET: 'short' })).toEqual([
      'PAYLOAD_SECRET must be at least 32 characters',
    ])
  })

  it('rejects a non-Postgres DATABASE_URL', () => {
    expect(problemsFor({ ...valid, DATABASE_URL: 'mongodb://localhost/x' })).toEqual([
      'DATABASE_URL must start with postgres:// or postgresql://',
    ])
  })

  it('accepts a full R2 config', () => {
    const env = parseEnv({ ...valid, ...r2 })
    expect(env.R2_PUBLIC_BUCKET).toBe('moubine-public')
  })

  it('names every missing R2 value when R2 is only half set', () => {
    const problems = problemsFor({ ...valid, R2_ACCOUNT_ID: r2.R2_ACCOUNT_ID })
    expect(problems.map((problem) => problem.split(' ')[0])).toEqual(
      R2_KEYS.filter((key) => key !== 'R2_ACCOUNT_ID'),
    )
  })

  it('lists every problem at once with a hint to fix them', () => {
    try {
      parseEnv({})
    } catch (error) {
      expect(error).toBeInstanceOf(EnvError)
      const message = (error as EnvError).message
      for (const key of Object.keys(valid)) expect(message).toContain(key)
      expect(message).toContain('.env.example')
      return
    }
    throw new Error('expected parseEnv to throw')
  })
})
