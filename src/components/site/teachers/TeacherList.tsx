import { getTranslations } from 'next-intl/server'

import { ArchPhoto } from '@/components/brand/Arch'
import { teacherPhotoUrl } from '@/components/site/home/pick'
import { Link } from '@/i18n/navigation'
import type { Teacher } from '@/payload-types'

import { teacherHref } from './links'

/**
 * The teachers as a row of arches with their names (plan 13), shown once there are several. Each
 * card is one link to the teacher's page; the name is the link's heading.
 */
export async function TeacherList({ teachers }: { teachers: Teacher[] }) {
  const t = await getTranslations('Teachers')
  const home = await getTranslations('Home')

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-x-12 gap-y-14">
      {teachers.flatMap((teacher) => {
        const href = teacherHref(teacher)
        if (!href) return []
        return (
          <li key={teacher.id}>
            <Link href={href} className="group flex flex-col gap-5 text-green no-underline">
              <ArchPhoto
                src={teacherPhotoUrl(teacher)}
                alt={t('photoAlt', { name: teacher.name })}
                placeholder={home('teacherPhoto')}
                sizes="(min-width: 1024px) 280px, 60vw"
                className="w-full max-w-[280px]"
              />
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-[25px] leading-[1.4] font-medium group-hover:underline group-hover:decoration-1 group-hover:underline-offset-[6px]">
                  {teacher.name}
                </h2>
                <p className="text-muted">{teacher.headline}</p>
                <span className="pt-2 font-medium underline underline-offset-4">
                  {t('list.view')}
                </span>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
