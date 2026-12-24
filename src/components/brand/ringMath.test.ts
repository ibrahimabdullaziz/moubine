import { describe, expect, it } from 'vitest'

import { indexAt, shortestSteps, swipeSteps } from './ringMath'

describe('indexAt', () => {
  it('wraps forwards and backwards', () => {
    expect(indexAt(0, 28)).toBe(0)
    expect(indexAt(29, 28)).toBe(1)
    expect(indexAt(-1, 28)).toBe(27)
    expect(indexAt(-57, 28)).toBe(27)
  })
})

describe('shortestSteps', () => {
  it('goes from alif back to ya in one step', () => {
    expect(shortestSteps(0, 27, 28)).toBe(-1)
  })

  it('goes from ya forward to alif in one step', () => {
    expect(shortestSteps(27, 0, 28)).toBe(1)
  })

  it('takes the shorter side', () => {
    expect(shortestSteps(0, 5, 28)).toBe(5)
    expect(shortestSteps(0, 20, 28)).toBe(-8)
    expect(shortestSteps(3, 3, 28)).toBe(0)
  })

  it('goes forward when both sides are equal', () => {
    expect(shortestSteps(0, 14, 28)).toBe(14)
  })

  it('never turns more than half the ring', () => {
    for (let from = 0; from < 28; from++) {
      for (let to = 0; to < 28; to++) {
        const steps = shortestSteps(from, to, 28)
        expect(Math.abs(steps)).toBeLessThanOrEqual(14)
        expect(indexAt(from + steps, 28)).toBe(to)
      }
    }
  })
})

describe('swipeSteps', () => {
  it('ignores short or mostly vertical moves', () => {
    expect(swipeSteps(30, 0)).toBe(0)
    expect(swipeSteps(80, 70)).toBe(0)
  })

  it('turns forward on a swipe to the right and back on a swipe to the left', () => {
    expect(swipeSteps(60, 5)).toBe(1)
    expect(swipeSteps(-60, 5)).toBe(-1)
  })

  it('turns more for a longer swipe, up to the limit', () => {
    expect(swipeSteps(210, 0)).toBe(3)
    expect(swipeSteps(-2000, 0)).toBe(-7)
  })
})
