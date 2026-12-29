import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { ArchPhoto } from '@/components/brand/Arch'
import { teacherPhotoUrl } from '@/components/site/home/pick'
import { Breadcrumb, type Crumb } from '@/components/site/shell/Breadcrumb'
import { Link } from '@/i18n/navigation'
import { LOCALES, type Locale } from '@/i18n/locales'
import type { Teacher } from '@/payload-types'

/**
 * The top of a teacher's page (plan 13): the photo in the arch, the name as the page title, the
 * one-line introduction, the languages and subjects they teach, and the two ways to go on. No
 * screen in the design: it is the home page's teacher section (gold-pale, photo in the arch)
 * with the breadcrumb of the other inner pages above it.
 */
export async function TeacherHero({
  teacher,
  crumbs,
  subjects,
  actions,
}: {
  teacher: Teacher
  crumbs: readonly Crumb[]
  /** The teacher's subjects published in this language, with their page slugs. */
  subjects: { id: string; name: string; slug: string }[]
  actions: ReactNode
}) {
  const t = await getTranslations('Teachers.page')
  const tPhoto = await getTranslations('Teachers')
  const home = await getTranslations('Home')
  const names = await getTranslations('Locale.names')
  const spoken = LOCALES.filter((locale) => teacher.languages?.includes(locale))

  return (
    <section className="bg-gold-pale">
      <div className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(56px,7vw,104px)]">
        <Breadcrumb items={crumbs} className="mb-[clamp(28px,4vw,56px)]" />
        <div className="flex flex-wrap items-center gap-x-24 gap-y-9">
          <ArchPhoto
            src={teacherPhotoUrl(teacher)}
            alt={tPhoto('photoAlt', { name: teacher.name })}
            placeholder={home('teacherPhoto')}
            priority
            className="w-full max-w-[clamp(250px,29vw,410px)] min-w-0 flex-[1_1_260px]"
          />
          <div className="flex min-w-0 flex-[1.3_1_320px] flex-col items-start gap-[22px]">
            <h1 className="font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal text-balance ar:leading-[1.3]">
              {teacher.name}
            </h1>
            <p className="max-w-[28em] text-xl">{teacher.headline}</p>
            <dl className="flex flex-col gap-3 text-muted">
              {spoken.length > 0 && (
                <div className="flex flex-wrap gap-x-3">
                  <dt className="font-medium text-green">{t('languagesTitle')}</dt>
                  <dd>
                    {spoken.map((locale: Locale, index) => (
                      <span key={locale}>
                        {index > 0 && ', '}
                        <span lang={locale} dir={locale === 'ar' ? 'rtl' : undefined}>
                          {names(locale)}
                        </span>
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {subjects.length > 0 && (
                <div className="flex flex-wrap gap-x-3">
                  <dt className="font-medium text-green">{t('subjectsTitle')}</dt>
                  <dd>
                    {subjects.map((subject, index) => (
                      <span key={subject.id}>
                        {index > 0 && ', '}
                        <Link
                          href={{
                            pathname: '/courses/[subject]',
                            params: { subject: subject.slug },
                          }}
                          className="underline underline-offset-4"
                        >
                          {subject.name}
                        </Link>
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-1.5">{actions}</div>
          </div>
        </div>
      </div>
    </section>
  )
}
