import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'

import { Logo } from '@/components/brand/Logo'
import { ArchShape, BookShape, DammaShape } from '@/components/brand/Shapes'
import { LocaleSwitcher } from '@/components/site/LocaleSwitcher'
import { LessonText } from '@/components/ui/LessonText'
import { CALM_GREENS, calmPaletteCss } from '@/design/calmProposal'
import { COLORS, type ColorName } from '@/design/colors'

import { PaletteSwitch } from './PaletteSwitch'

/**
 * Internal page that shows the design system next to docs/design/screens/Identity.html.
 * Only in development: a production build serves a 404, and it is never indexed.
 * The components section arrives with plan 05.
 */
const isProduction = process.env.NODE_ENV === 'production'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Design')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

const SWATCHES: {
  color: ColorName
  key: 'green' | 'greenLight' | 'paper' | 'mint' | 'goldPale' | 'gold' | 'goldDark'
  className: string
}[] = [
  { color: 'green', key: 'green', className: 'flex-[2.4_1_150px] bg-green text-paper' },
  {
    color: 'green-light',
    key: 'greenLight',
    className: 'flex-[1.2_1_150px] bg-green-light text-paper',
  },
  { color: 'paper', key: 'paper', className: 'flex-[2_1_150px] bg-paper' },
  { color: 'mint', key: 'mint', className: 'flex-[1_1_150px] bg-mint' },
  { color: 'gold-pale', key: 'goldPale', className: 'flex-[1_1_150px] bg-gold-pale' },
  { color: 'gold', key: 'gold', className: 'flex-[1_1_150px] bg-gold' },
  { color: 'gold-dark', key: 'goldDark', className: 'flex-[0.8_1_150px] bg-gold-dark text-white' },
]

const SECTION = 'mx-auto flex max-w-[1248px] flex-col gap-10 px-page pt-28'

export default async function DesignPage() {
  if (isProduction) notFound()

  const t = await getTranslations('Design')
  const tBrand = await getTranslations('Brand')
  const locale = await getLocale()
  const latinLang = locale === 'en' ? 'en' : 'fr'

  const shapes = [
    { key: 'arch', shape: <ArchShape className="h-24 w-auto text-green" /> },
    { key: 'book', shape: <BookShape className="w-28 text-green" /> },
    { key: 'damma', shape: <DammaShape className="h-[84px] w-auto text-logo-damma-on-paper" /> },
  ] as const

  const fontRows = [
    {
      key: 'display',
      sample: (
        <span lang="ar" dir="rtl" className="font-display text-h1 leading-[1.4]">
          {t('samples.arabicHeading')}
        </span>
      ),
    },
    {
      key: 'display',
      sample: (
        <span lang={latinLang} dir="ltr" className="font-display text-h1 leading-[1.4]">
          {t('samples.latinHeading')}
        </span>
      ),
    },
    {
      key: 'section',
      sample: <span className="font-display text-h2 leading-[1.4]">{t('samples.section')}</span>,
    },
    {
      key: 'small',
      sample: (
        <span className="font-display text-[26px] leading-[1.4] font-medium">
          {t('samples.small')}
        </span>
      ),
    },
    { key: 'body', sample: <span className="leading-[1.4]">{t('samples.body')}</span> },
    {
      key: 'lesson',
      sample: <LessonText className="text-[54px] leading-[1.4]">{t('samples.lesson')}</LessonText>,
    },
  ] as const

  return (
    <main>
      {/* TEMPORARY: the calmer green proposal, see src/design/calmProposal.ts. */}
      <style>{calmPaletteCss}</style>
      <PaletteSwitch
        labels={{
          group: t('palette.group'),
          current: t('palette.current'),
          calm: t('palette.calm'),
        }}
      >
        <section className="relative flex h-[clamp(520px,55.6vw,800px)] justify-center overflow-hidden bg-green text-paper">
          <div
            aria-hidden
            className="absolute inset-x-0 top-[70px] bottom-0 mx-auto w-[min(700px,90vw)] rounded-t-full bg-green-light"
          />
          <div className="relative flex flex-col items-center gap-5 pt-[clamp(140px,16.4vw,236px)]">
            <h1 className="sr-only">{t('title')}</h1>
            <Logo variant="full" tone="dark" className="h-[clamp(240px,27.8vw,400px)]" />
            <span lang="fr" dir="ltr" className="text-xl text-muted-on-dark">
              {tBrand('tagline')}
            </span>
          </div>
        </section>

        <section className={SECTION}>
          <h2 className="text-h2">{t('sections.logo')}</h2>
          <div className="flex flex-wrap gap-x-10 gap-y-8">
            {shapes.map(({ key, shape }) => (
              <div
                key={key}
                className="flex flex-[1_1_240px] flex-col gap-3.5 border-t-2 border-green pt-6"
              >
                <div className="flex h-24 items-center">{shape}</div>
                <h3 className="text-2xl leading-[1.45]">{t(`shapes.${key}.name`)}</h3>
                <p className="text-muted">{t(`shapes.${key}.text`)}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-6">
            <Figure caption={t('logos.latin')} className="flex-[1.6_1_215px]" box="bg-white">
              <Logo variant="latin" className="h-[62px]" />
            </Figure>
            <Figure caption={t('logos.arabic')} box="bg-green">
              <Logo variant="arabic" tone="dark" className="h-24" />
            </Figure>
            <Figure caption={t('logos.full')} box="bg-gold-pale">
              <Logo variant="full" className="h-[200px]" />
            </Figure>
            <Figure caption={t('logos.icon')} box="bg-mint">
              {[92, 44, 28].map((size) => (
                <Image key={size} src="/icon.svg" alt="" width={size} height={size} unoptimized />
              ))}
            </Figure>
          </div>
        </section>

        <section className={SECTION}>
          <h2 className="text-h2">{t('sections.colors')}</h2>
          <div className="flex flex-wrap overflow-hidden rounded-card">
            {SWATCHES.map(({ color, key, className }) => (
              <div
                key={key}
                className={`flex min-h-[230px] min-w-0 flex-col justify-end gap-0.5 p-[22px] ${className}`}
              >
                <span className="font-medium">{t(`colors.${key}.name`)}</span>
                <bdi className="text-base group-data-[palette=calm]/palette:hidden">
                  {COLORS[color].toUpperCase()}
                </bdi>
                <bdi className="hidden text-base group-data-[palette=calm]/palette:inline">
                  {(color in CALM_GREENS
                    ? CALM_GREENS[color as keyof typeof CALM_GREENS]
                    : COLORS[color]
                  ).toUpperCase()}
                </bdi>
                <span className="text-base">{t(`colors.${key}.use`)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1248px] px-page py-28">
          <h2 className="mb-8 text-h2">{t('sections.fonts')}</h2>
          {fontRows.map(({ key, sample }, index) => (
            <div
              key={index}
              className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 border-t border-line py-[22px]"
            >
              {sample}
              <span className="text-base text-muted">{t(`fonts.${key}`)}</span>
            </div>
          ))}
          <LocaleSwitcher page={{ pathname: '/design' }} className="mt-16" />
        </section>
      </PaletteSwitch>
    </main>
  )
}

function Figure({
  caption,
  box,
  className = 'flex-[1_1_215px]',
  children,
}: {
  caption: string
  box: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <figure className={`flex flex-col gap-3 ${className}`}>
      <div
        className={`flex h-[280px] items-center justify-center gap-4 overflow-hidden rounded-card ${box}`}
      >
        {children}
      </div>
      <figcaption className="text-base text-muted">{caption}</figcaption>
    </figure>
  )
}
