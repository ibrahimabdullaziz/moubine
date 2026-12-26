import { getTranslations } from 'next-intl/server'
import type { ComponentProps } from 'react'

import { PriceTag } from '@/components/site/PriceTag'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { Locale } from '@/i18n/locales'
import type { Course } from '@/payload-types'

type Href = ComponentProps<typeof ButtonLink>['href']

/**
 * "Ce que vous saurez faire": the course's outcomes as a checked list, and next to it the card to
 * start, with the lowest price of a lesson, what the trial lesson is, and the two buttons. Without
 * outcomes the card stands alone; it is the page's second booking button.
 */
export async function CourseOutcomes({
  course,
  price,
  bookHref,
  locale,
}: {
  course: Course
  price: { cents: number; lessons: number } | null
  bookHref: Href
  locale: Locale
}) {
  const t = await getTranslations('Courses.course')
  const outcomes = (course.outcomes ?? []).map((item) => item.text).filter(Boolean)

  return (
    <section className="mx-auto flex max-w-[1248px] flex-wrap items-start gap-x-[88px] gap-y-14 px-page py-section">
      {outcomes.length > 0 && (
        <div className="min-w-0 flex-[1.7_1_340px]">
          <h2 className="font-display text-h2 leading-[1.16] font-normal text-balance ar:leading-[1.4]">
            {t('outcomesTitle')}
          </h2>
          <ul className="mt-8 text-xl">
            {outcomes.map((outcome, index) => (
              <li key={index} className="flex gap-3.5 border-t border-line py-4">
                <Icon name="check" size={24} strokeWidth={2.2} className="mt-1 text-gold-dark" />
                <span>{outcome}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 rounded-card bg-gold-pale px-8 py-9">
        <h2 className="font-display text-[28px] leading-[1.3] font-medium ar:leading-[1.45]">
          {t('start.title')}
        </h2>
        <PriceTag
          size="sm"
          locale={locale}
          cents={price?.cents ?? null}
          placeholder={t('start.pricePlaceholder')}
          suffix={price ? t('start.perLessonIn', { lessons: price.lessons }) : t('start.perLesson')}
        />
        <p className="text-[17px]">{t('start.trial')}</p>
        <ButtonLink
          href={bookHref}
          block
          className="mt-2"
          {...track('book', { location: 'course-card', course: course.slug ?? '' })}
        >
          {t('start.choose')}
        </ButtonLink>
        <WhatsAppLink
          block
          message={t.raw('askMessage') as string}
          data={{ course: course.title }}
          tracking={track('whatsapp', { location: 'course-card', course: course.slug ?? '' })}
        >
          {t('ask')}
        </WhatsAppLink>
      </aside>
    </section>
  )
}
