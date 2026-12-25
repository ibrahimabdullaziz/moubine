import { describe, expect, it } from 'vitest'

import { seedRefusal } from './guard'

describe('seedRefusal', () => {
  it('allows development and staging', () => {
    expect(seedRefusal({})).toBeNull()
    expect(seedRefusal({ NODE_ENV: 'development' })).toBeNull()
    expect(seedRefusal({ NODE_ENV: 'production', APP_ENV: 'staging' })).toBeNull()
  })

  it('refuses production', () => {
    expect(seedRefusal({ APP_ENV: 'production' })).toMatch(/production/)
    expect(seedRefusal({ NODE_ENV: 'production' })).toMatch(/staging/)
    expect(seedRefusal({ NODE_ENV: 'production', APP_ENV: 'development' })).toMatch(/staging/)
  })
})
