import { getTranslations } from 'next-intl/server'

import { LettersArc } from '@/components/brand/LettersArc'
import { SectionHeading } from '@/components/site/SectionHeading'
import { Link } from '@/components/ui/Link'
import type { Home } from '@/payload-types'

import { filled } from './text'

/** The example on the arc, as in the design: it shows what the student space looks like. */
const EXAMPLE_LIT = 12

/** Section 7, "Chaque lettre apprise s'allume": the progress arc and the student space. */
export async function ProgressSection({ home }: { home: Home }) {
  const t = await getTranslations('Home.progress')
  const shell = await getTranslations('Shell.nav')
  const arc = t('arc', { lit: EXAMPLE_LIT })

  return (
    <section className="bg-green text-paper">
      <div className="mx-auto flex max-w-[1248px] flex-wrap items-center gap-x-[88px] gap-y-14 px-page py-section">
        <div className="flex min-w-0 flex-[1_1_300px] flex-col items-start gap-5">
          <SectionHeading
            tone="dark"
            title={filled(home.progress?.title, t('title'))}
            description={filled(home.progress?.text, t('text'))}
            className="gap-5 [&>p]:max-w-[27em] [&>p]:text-[19px]"
          />
          <Link href="/account">{shell('account')}</Link>
        </div>
        <div className="relative min-w-0 flex-[1.5_1_320px]">
          <LettersArc lit={EXAMPLE_LIT} label={arc}>
            <p aria-hidden className="font-display text-[clamp(22px,2.4vw,32px)] leading-[1.4]">
              {arc}
            </p>
          </LettersArc>
        </div>
      </div>
    </section>
  )
}
