import { getTranslations } from 'next-intl/server'

import type { Course } from '@/payload-types'

/**
 * "Le programme" on dark green: how many stages and the rule for moving on, then each stage with
 * its Arabic letter or word in large gold type (decorative: the stage title says it in words).
 */
export async function CourseSyllabus({ course }: { course: Course }) {
  const t = await getTranslations('Courses.course')
  const stages = (course.syllabus ?? []).filter((stage) => stage.title)
  if (!stages.length) return null
  // The glyph column is kept for every stage as soon as one has a glyph, so the titles line up.
  const glyphs = stages.some((stage) => stage.glyph)

  return (
    <section id="programme" className="bg-green text-paper">
      <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-10 px-page py-section">
        <div className="flex flex-[1_1_260px] flex-col gap-[18px]">
          <h2 className="font-display text-h2 leading-[1.16] font-normal text-balance ar:leading-[1.4]">
            {t('syllabusTitle')}
          </h2>
          <p className="text-muted-on-dark">{t('syllabusText', { count: stages.length })}</p>
        </div>
        <ol className="min-w-0 flex-[2.2_1_340px]">
          {stages.map((stage, index) => (
            <li
              key={stage.id ?? index}
              className="flex gap-[clamp(20px,3vw,44px)] border-t border-line-on-dark py-[30px]"
            >
              {glyphs && (
                <span
                  lang="ar"
                  aria-hidden
                  className="w-[2.1em] flex-none text-center font-display text-[clamp(44px,5vw,68px)] leading-[1.2] text-gold"
                >
                  {stage.glyph}
                </span>
              )}
              <div className="flex flex-col gap-1.5 pt-1.5">
                <h3 className="font-display text-[26px] leading-[1.3] font-medium ar:leading-[1.45]">
                  {stage.title}
                </h3>
                {stage.description && <p className="text-muted-on-dark">{stage.description}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
