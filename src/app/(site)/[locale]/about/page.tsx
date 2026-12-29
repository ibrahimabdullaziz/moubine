import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { filled, rows } from '@/components/site/home/text'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/components/ui/cn'
import { Link } from '@/components/ui/Link'
import { getAbout, getTeachers } from '@/data/content'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/about' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('About')
  const about = await getAbout(locale)
  return {
    title: filled(about.seo?.title, t('metaTitle')),
    description: filled(about.seo?.description, t('metaDescription')),
    alternates: {
      canonical: localizedPath('/about', locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

type Item = { title: string; text: string }

/** One section: its title (and text) on one side, what it says on the other, like "Les cours". */
function Section({
  title,
  text,
  id,
  tone,
  children,
}: {
  title: ReactNode
  text?: ReactNode
  id?: string
  tone: 'paper' | 'white' | 'warm'
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className={cn(tone === 'white' && 'bg-white', tone === 'warm' && 'bg-gold-pale')}
    >
      <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-10 px-page py-section">
        <div className="flex flex-[1_1_240px] flex-col gap-[18px]">
          <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
            {title}
          </h2>
          {text && <p className="max-w-[22em] text-muted">{text}</p>}
        </div>
        <div className="min-w-0 flex-[2.6_1_320px]">{children}</div>
      </div>
    </section>
  )
}

/** Points as rows with a line on top, like the course rows: no card, no icon. */
function Points({ items }: { items: Item[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-x-12">
      {items.map((item, index) => (
        <li
          key={index}
          className="flex flex-col gap-2 border-t border-line py-[clamp(18px,1.9vw,26px)]"
        >
          <h3 className="font-display text-[25px] leading-[1.4] font-medium">{item.title}</h3>
          <p className="text-muted">{item.text}</p>
        </li>
      ))}
    </ul>
  )
}

/**
 * "À propos" (plan 13): the story, how we teach, who we work with and who the lessons do not
 * suit, and how children are protected. No screen in the design: the sections are the home
 * page's (title on one side, rows on the other) and the texts come from the `about` global, with
 * messages/{locale}.json as the original. What only the client knows (the story, other cases
 * where the lessons do not fit) is in brackets until written. Static.
 */
export default async function AboutPage() {
  const locale = await pageLocale()
  const t = await getTranslations('About')
  const shell = await getTranslations('Shell')
  const [about, teachers] = await Promise.all([getAbout(locale), getTeachers(locale)])
  const original = (key: string) => t.raw(key) as Item[]
  // With one teacher the list only redirects to their page: link there directly.
  const only = teachers.length === 1 ? teachers[0]?.slug : null
  const teacherLink = only
    ? { pathname: '/teachers/[slug]' as const, params: { slug: only } }
    : ('/teachers' as const)
  const story = filled(about.story?.text, t('story.text')).split(/\n{2,}/)

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(40px,5vw,72px)]">
        <Breadcrumb items={[{ label: filled(about.hero?.title, t('title')) }]} />
        <h1 className="mt-6 font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal text-balance ar:leading-[1.3]">
          {filled(about.hero?.title, t('title'))}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl text-muted">
          {filled(about.hero?.lead, t('lead'))}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
          <ButtonLink href="/book" data-main-action {...track('book', { location: 'about' })}>
            {shell('book')}
          </ButtonLink>
          <WhatsAppLink tracking={track('whatsapp', { location: 'about' })}>
            {shell('whatsapp')}
          </WhatsAppLink>
        </div>
      </section>

      <Section title={filled(about.story?.title, t('story.title'))} tone="white">
        <div className="flex max-w-[38em] flex-col gap-5 text-xl">
          {story.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </Section>

      <Section title={filled(about.method?.title, t('method.title'))} tone="paper">
        <Points items={rows(about.method?.items, original('method.items'))} />
      </Section>

      <Section title={filled(about.forWhom?.title, t('forWhom.title'))} tone="white">
        <Points items={rows(about.forWhom?.items, original('forWhom.items'))} />
      </Section>

      <Section title={filled(about.notFor?.title, t('notFor.title'))} tone="paper">
        <Points items={rows(about.notFor?.items, original('notFor.items'))} />
      </Section>

      <Section
        id="protection"
        title={filled(about.safeguarding?.title, t('safeguarding.title'))}
        text={filled(about.safeguarding?.text, t('safeguarding.text'))}
        tone="warm"
      >
        <Points items={rows(about.safeguarding?.items, original('safeguarding.items'))} />
      </Section>

      {teachers.length > 0 && (
        <Section
          title={t('meet.title')}
          text={teachers.length > 1 ? t('meet.textMany') : t('meet.textOne')}
          tone="white"
        >
          <Link href={teacherLink}>
            {teachers.length > 1 ? t('meet.linkMany') : t('meet.linkOne')}
          </Link>
        </Section>
      )}
    </SiteShell>
  )
}
