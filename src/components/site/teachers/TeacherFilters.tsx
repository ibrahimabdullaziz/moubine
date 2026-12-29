import { getTranslations } from 'next-intl/server'

import { cn } from '@/components/ui/cn'
import { genderQuery, type Gender } from '@/domain/content/teacherPage'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/locales'

/**
 * "Enseignants / Enseignantes" as two links and "Tous" (plan 13), shown only when the list has
 * both. Plain addresses like the course filters (`/enseignants?genre=femme`): they work without
 * JavaScript, `nofollow`, and the page's canonical stays the unfiltered list.
 */
export async function TeacherFilters({
  current,
  genders,
  locale,
}: {
  current: Gender | undefined
  genders: Gender[]
  locale: Locale
}) {
  const t = await getTranslations('Teachers.list.filter')
  if (genders.length < 2) return null
  const options: { value: Gender | undefined; label: string }[] = [
    { value: undefined, label: t('all') },
    ...genders.map((value) => ({ value, label: t(value) })),
  ]

  return (
    <nav aria-label={t('label')}>
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => (
          <li key={option.value ?? 'all'}>
            <Link
              href={{ pathname: '/teachers', query: genderQuery(option.value, locale) }}
              rel="nofollow"
              aria-current={current === option.value ? 'true' : undefined}
              className={cn(
                'flex min-h-11 items-center rounded-pill border-[1.5px] px-5 transition-colors duration-(--dur-1)',
                current === option.value
                  ? 'border-green bg-green text-paper'
                  : 'border-line text-green hover:border-green',
              )}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
