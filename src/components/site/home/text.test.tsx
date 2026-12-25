import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { filled, isolateNumbers, rows, withName } from './text'

const html = (nodes: React.ReactNode) => renderToStaticMarkup(<>{nodes}</>)

describe('filled and rows', () => {
  it('uses the panel value when there is one', () => {
    expect(filled('Panel', 'Original')).toBe('Panel')
    expect(rows([1], [2, 3])).toEqual([1])
  })

  it('falls back to the original for empty values', () => {
    expect(filled(null, 'Original')).toBe('Original')
    expect(filled('   ', 'Original')).toBe('Original')
    expect(rows([], [2, 3])).toEqual([2, 3])
    expect(rows(undefined, [2])).toEqual([2])
  })
})

describe('isolateNumbers', () => {
  it('wraps times and dates in <bdi>, leaving the full stop outside', () => {
    expect(html(isolateNumbers('موعدنا الساعة 17:30.'))).toBe('موعدنا الساعة <bdi>17:30</bdi>.')
    expect(html(isolateNumbers('Le 12/01, à 9h'))).toBe('Le <bdi>12/01</bdi>, à <bdi>9</bdi>h')
  })

  it('leaves text without digits as it is', () => {
    expect(html(isolateNumbers('Bonjour'))).toBe('Bonjour')
  })
})

describe('withName', () => {
  it('puts the name in a <bdi> in place of {name}', () => {
    expect(html(withName('مع {name} في كل درس', 'Amina'))).toBe('مع <bdi>Amina</bdi> في كل درس')
  })

  it('handles the name twice or not at all', () => {
    expect(html(withName('{name} et {name}', 'A'))).toBe('<bdi>A</bdi> et <bdi>A</bdi>')
    expect(html(withName('Sans nom', 'A'))).toBe('Sans nom')
  })
})
