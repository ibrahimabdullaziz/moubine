import { getTranslations } from 'next-intl/server'

import { cn } from '@/components/ui/cn'
import type { Letter } from '@/data/letters'

import { LettersRingTurner } from './LettersRingTurner'
import { OpenBook } from './OpenBook'

/**
 * The ring of letters at the top of the home page (docs/design/screens/Main.html): a disc rising
 * from below, the 28 letters around it, and the selected letter in the middle above the open
 * book, with its name and where it is pronounced.
 *
 * Letter `i` sits at an angle of `-i × 360 / 28`, so the ring reads right to left like the
 * alphabet in every language. The HTML is complete from the server with alif on top; the turning
 * (taps, buttons, arrow keys, swipe) is in `LettersRingTurner`.
 *
 * The box overlaps the hero above it by 60px, as in the design, and lets taps through there.
 */
export async function LettersRing({
  letters,
  rise = false,
  className,
}: {
  letters: Letter[]
  /** The disc rises once when the page opens. Only for the home page. */
  rise?: boolean
  className?: string
}) {
  if (letters.length === 0) return null
  const t = await getTranslations('LettersRing')

  return (
    <div
      className={cn(
        'pointer-events-none relative -mt-15 h-[clamp(622px,48vw,690px)] overflow-hidden',
        className,
      )}
    >
      <LettersRingTurner
        letters={letters}
        labels={{ ring: t('label'), next: t('next'), previous: t('previous') }}
        book={<OpenBook className="w-full" />}
        rise={rise}
      />
    </div>
  )
}
