import { describe, expect, it } from 'vitest'

import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'
import { t, tIn } from './admin'

function keysOf(node: unknown, prefix = ''): string[] {
  if (typeof node === 'string') return [prefix]
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    keysOf(value, prefix ? `${prefix}.${key}` : key),
  )
}

describe('admin messages', () => {
  it('has the same keys in the three languages', () => {
    const french = keysOf(fr).sort()
    expect(keysOf(ar).sort()).toEqual(french)
    expect(keysOf(en).sort()).toEqual(french)
  })

  it('builds a label for every admin language', () => {
    expect(t('groups.people')).toEqual({ fr: 'Personnes', ar: 'الأشخاص', en: 'People' })
  })

  it('falls back to French for a language the panel does not offer', () => {
    expect(tIn('de', 'users.roles.owner')).toBe('Propriétaire')
    expect(tIn('ar', 'users.roles.owner')).toBe('المالك')
  })
})
