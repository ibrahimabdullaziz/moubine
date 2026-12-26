import { getTranslations } from 'next-intl/server'

import { Icon, type IconName } from '@/components/ui/Icon'
import type { Course } from '@/payload-types'

/**
 * The white strip under the course hero: who it is for, how long a lesson lasts, how it happens
 * (a WhatsApp video call) and the language of the explanations. A lesson length not set in the
 * panel stays a bracketed placeholder, as in the design.
 */
export async function CourseFacts({ course }: { course: Course }) {
  const t = await getTranslations('Courses.course.facts')
  const labels = await getTranslations('CourseLabels')
  const facts: { icon: IconName; title: string; text: string }[] = [
    {
      icon: 'person',
      title: labels(`audience.${course.audience}`),
      text: labels(`levelTitle.${course.level}`),
    },
    {
      icon: 'clock',
      title: course.durationMinutes
        ? t('duration', { minutes: course.durationMinutes })
        : t('durationMissing'),
      text: t('rhythm'),
    },
    { icon: 'phone', title: t('call'), text: t(`format.${course.format}`) },
    { icon: 'globe', title: t('language'), text: t('reading') },
  ]

  return (
    <section className="bg-white">
      <ul className="mx-auto flex max-w-[1248px] flex-wrap justify-between gap-x-10 gap-y-7 px-page py-10">
        {facts.map((fact) => (
          <li key={fact.icon} className="flex items-start gap-3.5">
            <Icon name={fact.icon} size={24} className="mt-0.5 text-gold-dark" />
            <div>
              <p className="font-medium">{fact.title}</p>
              <p className="text-[17px] text-muted">{fact.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
