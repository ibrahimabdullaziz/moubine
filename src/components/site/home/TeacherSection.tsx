import { getTranslations } from 'next-intl/server'

import { TeacherCard } from '@/components/site/Cards'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { qualificationLine, shownQualifications } from '@/domain/content/teacherPage'
import type { Home, Teacher } from '@/payload-types'

import { teacherPhotoUrl } from './pick'
import { filled, withName } from './text'

/**
 * Section 6, "Toujours la même personne en face de vous": the teacher's photo in the arch, the
 * text with their name, their qualifications once verified in the panel (never invented), and a button
 * to ask them a question on WhatsApp.
 */
export async function TeacherSection({ home, teacher }: { home: Home; teacher: Teacher | null }) {
  const t = await getTranslations('Home')
  const section = home.teacher
  const name = teacher?.name ?? ''
  const credentials = shownQualifications(teacher?.qualifications).map(qualificationLine)

  return (
    <section className="bg-gold-pale">
      <div className="mx-auto max-w-[1248px] px-page py-section">
        <TeacherCard
          title={filled(section?.title, t('teacher.title'))}
          bio={withName(filled(section?.text, t.raw('teacher.text') as string), name)}
          credentials={credentials.length ? credentials.join(' · ') : t('teacher.credentials')}
          photo={teacherPhotoUrl(teacher)}
          photoAlt={name ? `${t('teacherPhoto')}: ${name}` : t('teacherPhoto')}
          photoPlaceholder={t('teacherPhoto')}
          action={
            <WhatsAppLink
              message={filled(section?.askMessage, t('teacher.askMessage'))}
              tracking={track('whatsapp', { location: 'teacher' })}
            >
              {filled(section?.ask, t('teacher.ask'))}
            </WhatsAppLink>
          }
        />
      </div>
    </section>
  )
}
