import { getTranslations } from 'next-intl/server'

import { hasRichText, RichText } from '@/components/site/RichText'
import { type ShownQualification } from '@/domain/content/teacherPage'
import type { Locale } from '@/i18n/locales'
import type { Teacher } from '@/payload-types'

/**
 * The white part of a teacher's page: their own presentation from the panel, then the degrees and
 * ijazas the institute has seen the proof of. A section with nothing to show is left out; for the
 * starter teacher the qualifications show the bracketed line from the home page instead, so the
 * place is visible and the page does not look unfinished by accident.
 */
export async function TeacherBody({
  teacher,
  qualifications,
  locale,
}: {
  teacher: Teacher
  qualifications: ShownQualification[]
  locale: Locale
}) {
  const t = await getTranslations('Teachers.page')
  const home = await getTranslations('Home')
  const bio = hasRichText(teacher.bio) ? teacher.bio : null
  const placeholder = teacher.isPlaceholder && qualifications.length === 0
  if (!bio && qualifications.length === 0 && !placeholder) return null

  return (
    <section className="bg-white">
      <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-14 px-page py-section">
        {bio && (
          <div className="flex min-w-0 flex-[1.4_1_340px] flex-col gap-6">
            <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
              {t('bioTitle', { name: teacher.name })}
            </h2>
            <RichText data={bio} locale={locale} />
          </div>
        )}
        {(qualifications.length > 0 || placeholder) && (
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
            <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
              {t('qualificationsTitle')}
            </h2>
            {placeholder ? (
              <p className="border-t border-line pt-4 text-muted">{home('teacher.credentials')}</p>
            ) : (
              <>
                <ul>
                  {qualifications.map((item, index) => (
                    <li key={index} className="flex flex-col gap-1 border-t border-line py-4">
                      <span className="font-display text-[22px] leading-[1.4] font-medium">
                        {item.title}
                      </span>
                      <span className="text-muted">
                        {item.institution} · <bdi>{item.year}</bdi>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-base text-muted">{t('qualificationsNote')}</p>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
