import { getTranslations } from 'next-intl/server'

import { LettersRing } from '@/components/brand/LettersRing'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { getRingLetters } from '@/data/content'
import type { Locale } from '@/i18n/locales'
import type { Home } from '@/payload-types'

import { filled } from './text'

/**
 * Section 1: the title, what we teach and to whom, the booking button, and the letters ring.
 * The title is the largest thing on the first screen (text, not a picture, for the LCP), and the
 * booking button is visible without scrolling at 360px.
 */
export async function HomeHero({ home, locale }: { home: Home; locale: Locale }) {
  const t = await getTranslations('Home')
  const shell = await getTranslations('Shell')
  const letters = await getRingLetters(locale)

  return (
    <section className="overflow-hidden bg-green text-paper">
      <div className="flex flex-col items-center px-5 pt-[clamp(28px,3.4vw,52px)] text-center">
        <h1 className="max-w-[14em] text-h1 leading-[1.1] text-balance ar:leading-[1.3]">
          {filled(home.hero?.title, t('title'))}
        </h1>
        <p className="mt-6 max-w-[33em] text-xl text-balance text-muted-on-dark">
          {filled(home.hero?.lead, t('lead'))}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <ButtonLink
            href="/book"
            tone="dark"
            data-main-action
            {...track('book', { location: 'hero' })}
          >
            {shell('book')}
          </ButtonLink>
          <WhatsAppLink tone="dark" tracking={track('whatsapp', { location: 'hero' })}>
            {shell('whatsapp')}
          </WhatsAppLink>
        </div>
      </div>
      <LettersRing letters={letters} rise />
    </section>
  )
}
