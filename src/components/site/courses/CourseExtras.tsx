import { getTranslations } from 'next-intl/server'

import { hasRichText, RichText } from '@/components/site/RichText'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/locales'
import type { Course, Resource } from '@/payload-types'

/**
 * What is only this course's, on white after the syllabus, when the panel has it: its long text,
 * then "Avant de commencer" with what it expects and the materials that go with it (the course
 * rows of the design: a line on top, the title, one line).
 */
export async function CourseExtras({ course, locale }: { course: Course; locale: Locale }) {
  const t = await getTranslations('Courses.course')
  const body = hasRichText(course.body) ? course.body : null
  const prerequisites = course.prerequisites?.trim()
  const materials = (course.materials ?? []).filter(
    (item): item is Resource => typeof item === 'object' && Boolean(item?.slug),
  )
  if (!body && !prerequisites && !materials.length) return null

  return (
    <section className="bg-white">
      <div className="mx-auto flex max-w-[1248px] flex-col gap-section px-page py-section">
        {body && <RichText data={body} locale={locale} className="mx-auto w-full" />}
        {(prerequisites || materials.length > 0) && (
          <div className="flex flex-wrap gap-x-[88px] gap-y-10">
            <h2 className="flex-[1_1_240px] font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
              {t('prerequisitesTitle')}
            </h2>
            <div className="min-w-0 flex-[2.2_1_320px]">
              {prerequisites && (
                <p className="border-t border-line py-6 text-xl whitespace-pre-line">
                  {prerequisites}
                </p>
              )}
              {materials.length > 0 && (
                <>
                  <h3 className="border-t border-line pt-6 font-display text-[26px] leading-[1.3] font-medium ar:leading-[1.45]">
                    {t('materialsTitle')}
                  </h3>
                  <ul className="pb-2">
                    {materials.map((item) => (
                      <li key={item.id} className="py-2">
                        <Link
                          href={{ pathname: '/resources/[slug]', params: { slug: item.slug! } }}
                          className="underline underline-offset-4"
                        >
                          {item.title}
                        </Link>
                        {item.description && (
                          <span className="text-muted"> · {item.description}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
