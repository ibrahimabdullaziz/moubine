import { cn } from '@/components/ui/cn'
import type { Letter } from '@/data/letters'

import { OpenBook } from './OpenBook'

/**
 * The ring of letters at the top of the home page (docs/design/screens/Main.html): a disc rising
 * from below, the 28 letters around it, and the selected letter in the middle above the open
 * book, with its name and where it is pronounced.
 *
 * This is the still, server-rendered ring: complete in the HTML and correct without JavaScript.
 * Plan 06 makes it turn (buttons, arrow keys, swipe) and adds the rise of the disc.
 * Letter `i` sits at an angle of `-i × 360 / 28`, so the ring reads right to left like the
 * alphabet in every language: the box is laid out left to right on purpose.
 */
export function LettersRing({
  letters,
  active = 0,
  className,
}: {
  letters: Letter[]
  /** Index of the letter shown in the middle and lit on the ring. */
  active?: number
  className?: string
}) {
  const current = letters[active] ?? letters[0]
  if (!current) return null
  const step = 360 / letters.length

  return (
    <div
      dir="ltr"
      className={cn('relative -mt-15 h-[clamp(622px,48vw,690px)] overflow-hidden', className)}
    >
      <div
        aria-hidden
        className="absolute top-[132px] left-1/2 aspect-square w-[clamp(920px,97.3vw,1400px)] -translate-x-1/2 rounded-full bg-green-light shadow-glow-letters"
      >
        <div
          lang="ar"
          className="absolute inset-0"
          style={{ transform: `rotate(${active * step}deg)` }}
        >
          {letters.map((letter, index) => (
            <span
              key={letter.order}
              className={cn(
                'absolute top-0 left-1/2 -ml-[42px] flex h-1/2 w-[84px] origin-bottom justify-center pt-[18px]',
                'font-display text-[clamp(42px,4.2vw,60px)] leading-[1.4]',
                index === active ? 'text-gold' : 'text-letter-ring',
              )}
              style={{ transform: `rotate(${-index * step}deg)` }}
            >
              {letter.letter}
            </span>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 top-[clamp(248px,20vw,284px)] flex flex-col items-center px-5 text-center">
        <p
          lang="ar"
          dir="rtl"
          className="w-[1.5em] font-display text-[clamp(116px,11vw,156px)] leading-[1.32] text-gold"
        >
          {current.letter}
        </p>
        <OpenBook className="mt-1.5 w-[clamp(124px,11vw,158px)]" />
        <p dir="auto" className="mt-3.5 font-display text-[27px] leading-[1.5] text-paper">
          {current.name}
        </p>
        <p dir="auto" className="text-muted-on-dark">
          {current.articulation}
        </p>
      </div>
    </div>
  )
}
