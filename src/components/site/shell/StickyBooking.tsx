import { getTranslations } from 'next-intl/server'
import type { ComponentProps, ReactNode } from 'react'

import { track } from '@/components/site/track'
import { ButtonLink } from '@/components/ui/Button'

export type StickyBookingProps = {
  /** Where the button goes: the booking screen with the course chosen (plan 12). */
  href?: ComponentProps<typeof ButtonLink>['href']
  /** A `PriceTag` (or its placeholder) shown before the button. */
  price?: ReactNode
}

/**
 * The booking button fixed to the bottom of small screens, on course pages only (plan 10). It
 * shows once the course's own booking button (`data-main-action`) has scrolled away (see
 * HeaderScroll), and the space it takes is kept at the end of the page so it never hides the
 * footer links. With a price, the price sits before a shorter button.
 */
export async function StickyBooking({ href = '/book', price }: StickyBookingProps) {
  const t = await getTranslations('Shell')

  return (
    <>
      <div aria-hidden className="h-[calc(80px+env(safe-area-inset-bottom))] md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 hidden border-t border-line bg-paper px-page pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] max-md:[html[data-past-booking]_&]:block">
        <div className="flex items-center justify-between gap-4">
          {price && <div className="min-w-0">{price}</div>}
          <ButtonLink
            href={href}
            block={!price}
            className={price ? 'shrink-0' : undefined}
            {...track('book', { location: 'sticky' })}
          >
            {t('book')}
          </ButtonLink>
        </div>
      </div>
    </>
  )
}
