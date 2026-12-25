import { getTranslations } from 'next-intl/server'

import { track } from '@/components/site/track'
import { ButtonLink } from '@/components/ui/Button'

/**
 * The booking button fixed to the bottom of small screens, on course pages only (plan 10). It
 * shows once the course's own booking button (`data-main-action`) has scrolled away (see
 * HeaderScroll), and the space it takes is kept at the end of the page so it never hides the
 * footer links.
 */
export async function StickyBooking() {
  const t = await getTranslations('Shell')

  return (
    <>
      <div aria-hidden className="h-[calc(80px+env(safe-area-inset-bottom))] md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 hidden border-t border-line bg-paper px-page pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] max-md:[html[data-past-booking]_&]:block">
        <ButtonLink href="/book" block {...track('book', { location: 'sticky' })}>
          {t('book')}
        </ButtonLink>
      </div>
    </>
  )
}
