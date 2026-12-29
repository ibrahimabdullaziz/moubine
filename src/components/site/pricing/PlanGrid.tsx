import { getTranslations } from 'next-intl/server'

import { packagePrice } from '@/components/site/home/pick'
import { PriceTag } from '@/components/site/PriceTag'
import { track } from '@/components/site/track'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/components/ui/cn'
import { Link } from '@/components/ui/Link'
import { lessonsIn } from '@/domain/content/coursePage'
import { lessonPriceCents } from '@/domain/content/pricing'
import { formatPrice } from '@/i18n/format'
import type { Locale } from '@/i18n/locales'
import type { Package } from '@/payload-types'

/** The most packages shown side by side (plan 14): more would not fit a phone or a decision. */
export const MAX_PLANS = 3

/**
 * The packages with everything a visitor needs to compare them: the total, the number of
 * lessons and their length, the price of one lesson (computed from the package, never typed),
 * and how long the package is valid. The highlighted package is dark and larger, as on the home
 * page; a price not set yet stays "[PRIX] €". The prices are text in the HTML.
 */
export async function PlanGrid({ packages, locale }: { packages: Package[]; locale: Locale }) {
  const t = await getTranslations('Pricing.plan')
  const home = await getTranslations('Home.pricing')

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] items-center">
      {packages.slice(0, MAX_PLANS).map((pack) => {
        const featured = Boolean(pack.highlighted)
        const perLesson = lessonPriceCents(pack)
        const choose = home('choose', { name: pack.name })
        const tracking = track('book', {
          location: 'pricing-page',
          package: `${lessonsIn(pack)}x${pack.lessonMinutes}`,
        })
        const rows = [
          [t('lessons'), <bdi key="l">{lessonsIn(pack)}</bdi>],
          [t('lessonLength'), t('minutes', { minutes: pack.lessonMinutes })],
          [
            t('perLesson'),
            <bdi key="p">
              {perLesson === null ? (
                <span data-placeholder>{t('perLessonMissing')}</span>
              ) : (
                formatPrice(perLesson, locale, pack.currency)
              )}
            </bdi>,
          ],
          [t('validity'), t('days', { days: pack.validityDays })],
        ] as const

        return (
          <div
            key={pack.id}
            className={cn(
              'flex flex-col items-start gap-3 px-10',
              featured
                ? 'rounded-card bg-green py-[clamp(36px,4.2vw,60px)] text-paper'
                : 'border-y border-line py-[clamp(28px,3.2vw,44px)] text-green',
            )}
          >
            <h3 className="font-display text-[28px] leading-[1.3] font-medium ar:leading-[1.45]">
              {pack.name}
            </h3>
            <PriceTag
              cents={packagePrice(pack)}
              currency={pack.currency}
              locale={locale}
              placeholder={home('price')}
              size={featured ? 'lg' : 'md'}
            />
            {pack.tagline && (
              <p className={cn('text-[17px]', featured ? 'text-muted-on-dark' : 'text-muted')}>
                {pack.tagline}
              </p>
            )}
            <dl className="my-3 grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[17px]">
              {rows.map(([label, value]) => (
                <div key={label} className="col-span-2 grid grid-cols-subgrid">
                  <dt className={featured ? 'text-muted-on-dark' : 'text-muted'}>{label}</dt>
                  <dd className="text-end font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            {featured ? (
              <ButtonLink href="/book" tone="dark" {...tracking}>
                {choose}
              </ButtonLink>
            ) : (
              <Link href="/book" {...tracking}>
                {choose}
              </Link>
            )}
          </div>
        )
      })}
    </div>
  )
}
