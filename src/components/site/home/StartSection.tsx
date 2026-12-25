import { getTranslations } from 'next-intl/server'

import { Arch, archLift } from '@/components/brand/Arch'
import { SectionHeading } from '@/components/site/SectionHeading'
import { track } from '@/components/site/track'
import { cn } from '@/components/ui/cn'
import { Link } from '@/i18n/navigation'
import type { Home, Subject } from '@/payload-types'

import { filled } from './text'

/** The two cards' colours, in the design's order: the Quran on mint, Arabic on gold-pale. */
const TONES = [
  { card: 'bg-mint', arch: 'text-green', word: 'text-paper' },
  { card: 'bg-gold-pale', arch: 'text-gold', word: 'text-green' },
] as const

/**
 * Section 2, "Par quoi commencer ?": one card per subject, the whole card a link to the subject,
 * with its Arabic word in an arch that lifts on hover and focus. The first two subjects by order.
 */
export async function StartSection({ home, subjects }: { home: Home; subjects: Subject[] }) {
  const t = await getTranslations('Home.start')
  const cards = subjects.filter((subject) => subject.slug).slice(0, 2)
  if (!cards.length) return null

  return (
    <section className="mx-auto max-w-[1248px] px-page py-section">
      <SectionHeading title={filled(home.start?.title, t('title'))} className="mb-12" />
      <div className="flex flex-wrap overflow-hidden rounded-card">
        {cards.map((subject, index) => {
          const tone = TONES[index % TONES.length]!
          return (
            <Link
              key={subject.id}
              href={{ pathname: '/courses/[subject]', params: { subject: subject.slug! } }}
              className={cn(
                'group relative flex flex-[1_1_320px] flex-col gap-3 overflow-hidden p-[clamp(28px,3.2vw,44px)] pb-[clamp(258px,21vw,300px)] text-green',
                tone.card,
              )}
              {...track('subject', { subject: subject.slug! })}
            >
              <h3 className="font-display text-[34px] leading-[1.3] font-medium ar:leading-[1.45]">
                {subject.name}
              </h3>
              {subject.description && <p className="max-w-[24em]">{subject.description}</p>}
              <span className="pt-2 font-medium underline decoration-1 underline-offset-[6px] group-hover:decoration-2">
                {filled(subject.cardLink, t('link'))}
              </span>
              <span
                aria-hidden
                className={cn(
                  'absolute bottom-[calc(clamp(226px,17.4vw,250px)-440px)] left-1/2 flex size-[440px] -translate-x-1/2 justify-center',
                  archLift,
                )}
              >
                <Arch
                  ratio={440 / 330}
                  className={cn('absolute inset-x-0 top-0 mx-auto w-[330px]', tone.arch)}
                />
                {subject.archWord && (
                  <span
                    lang="ar"
                    dir="rtl"
                    className={cn(
                      'relative pt-[88px] font-display text-[82px] leading-[1.4] font-medium',
                      tone.word,
                    )}
                  >
                    {subject.archWord}
                  </span>
                )}
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
