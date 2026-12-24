import type { ReactNode } from 'react'

import { cn } from '@/components/ui/cn'
import { LETTER_COUNT, LETTERS } from '@/data/letters'

/**
 * The student's progress: the 28 letters on a half circle, the first `lit` ones lit. Alif sits at
 * the bottom right and the arc reads right to left like the alphabet, in every language, so the
 * box is always laid out left to right. Server-rendered and still, apart from the single pulse of
 * a newly learnt letter (`pulse`).
 *
 * Screen readers hear `label` only ("12 lettres sur 28 acquises"), not 28 letters one by one.
 * `children` sits at the bottom centre, inside the arc (the count and the next letter).
 */

// Letter centres in % of the box (2:1), copied from docs/design/screens/Identity.html.
const POSITIONS: readonly (readonly [number, number])[] = [
  [96.54, 87.2],
  [95.59, 77.63],
  [94.12, 68.31],
  [92.16, 59.35],
  [89.73, 50.84],
  [86.85, 42.89],
  [83.55, 35.58],
  [79.88, 28.99],
  [75.88, 23.2],
  [71.58, 18.27],
  [67.04, 14.26],
  [62.31, 11.21],
  [57.44, 9.16],
  [52.49, 8.13],
  [47.51, 8.13],
  [42.56, 9.16],
  [37.69, 11.21],
  [32.96, 14.26],
  [28.42, 18.27],
  [24.12, 23.2],
  [20.12, 28.99],
  [16.45, 35.58],
  [13.15, 42.89],
  [10.27, 50.84],
  [7.84, 59.35],
  [5.88, 68.31],
  [4.41, 77.63],
  [3.46, 87.2],
]

export function LettersArc({
  lit,
  pulse = false,
  label,
  tone = 'dark',
  className,
  children,
}: {
  /** Letters learnt, 0 to 28. Out-of-range values are clamped. */
  lit: number
  /**
   * The last lit letter was just learnt: it pulses once when the page opens, in CSS only. The
   * caller decides what "just" means (plan 25: learnt since the student's last visit).
   */
  pulse?: boolean
  /** Translated summary for screen readers, e.g. "12 lettres sur 28 acquises". */
  label: string
  tone?: 'dark' | 'light'
  className?: string
  children?: ReactNode
}) {
  const count = Math.max(0, Math.min(LETTER_COUNT, Math.round(lit)))

  return (
    <div className={cn('@container relative', className)}>
      <div
        role="img"
        aria-label={label}
        dir="ltr"
        lang="ar"
        className="relative aspect-[2/1] w-full font-display text-[clamp(11px,3cqw,23px)]"
      >
        {LETTERS.map((letter, index) => {
          const [left, top] = POSITIONS[index]!
          const on = index < count
          return (
            <span
              key={letter}
              aria-hidden
              className={cn(
                'absolute -mt-[0.8em] -ml-[1em] w-[2em] text-center leading-[1.6]',
                tone === 'dark'
                  ? on
                    ? 'text-gold'
                    : 'text-letter-off'
                  : on
                    ? 'text-gold-dark'
                    : 'text-letter-off-on-light',
                pulse && index === count - 1 && 'animate-letter-pulse',
              )}
              style={{ left: `${left}%`, top: `${top}%` }}
            >
              {letter}
            </span>
          )
        })}
      </div>
      {children && (
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center text-center">
          {children}
        </div>
      )}
    </div>
  )
}
