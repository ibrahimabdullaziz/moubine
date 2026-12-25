import { getTranslations } from 'next-intl/server'

import { PackageCard } from '@/components/site/Cards'
import { PriceTag } from '@/components/site/PriceTag'
import { SectionHeading } from '@/components/site/SectionHeading'
import { track } from '@/components/site/track'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import type { Locale } from '@/i18n/locales'
import type { Home, Package } from '@/payload-types'

import { packagePrice } from './pick'
import { filled } from './text'

/** Section 8, "Un forfait, vos horaires": the packages, the highlighted one dark and larger. */
export async function PricingSection({
  home,
  packages,
  locale,
}: {
  home: Home
  packages: Package[]
  locale: Locale
}) {
  const t = await getTranslations('Home.pricing')
  if (!packages.length) return null

  return (
    <section className="mx-auto max-w-[1248px] px-page py-section">
      <SectionHeading
        layout="split"
        title={filled(home.pricing?.title, t('title'))}
        description={filled(home.pricing?.text, t('text'))}
        className="mb-14 [&>p]:max-w-[26em] [&>p]:text-lg"
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] items-center">
        {packages.map((pack) => {
          const featured = Boolean(pack.highlighted)
          const choose = t('choose', { name: pack.name })
          // "8x60": eight lessons of 60 minutes, the same in every language and readable in reports.
          const lessons = pack.lessonMinutes ? Math.round(pack.minutes / pack.lessonMinutes) : 0
          const tracking = track('book', {
            location: 'pricing',
            package: `${lessons}x${pack.lessonMinutes}`,
          })
          return (
            <PackageCard
              key={pack.id}
              featured={featured}
              name={pack.name}
              price={
                <PriceTag
                  cents={packagePrice(pack)}
                  currency={pack.currency}
                  locale={locale}
                  placeholder={t('price')}
                  size={featured ? 'lg' : 'md'}
                />
              }
              note={pack.tagline}
              action={
                featured ? (
                  <ButtonLink href="/book" tone="dark" {...tracking}>
                    {choose}
                  </ButtonLink>
                ) : (
                  <Link href="/book" {...tracking}>
                    {choose}
                  </Link>
                )
              }
            />
          )
        })}
      </div>
    </section>
  )
}
