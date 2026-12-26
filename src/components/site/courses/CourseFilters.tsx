import { getTranslations } from 'next-intl/server'

import { cn } from '@/components/ui/cn'
import {
  courseFilterQuery,
  type CourseFilter,
  type FilterKey,
  withFilter,
} from '@/domain/content/courseFilters'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/locales'

type Option<K extends FilterKey> = { value: NonNullable<CourseFilter[K]>; label: string }

/**
 * The course list's filters as links, one row per filter: no JavaScript, no form, every choice
 * is a plain address (`/cours?niveau=debutant`) that can be shared. The current choice is
 * marked for screen readers with `aria-current`. Filtered addresses point search engines to
 * `/cours` (canonical) and the links are `nofollow`, so they are not crawled one by one.
 */
export async function CourseFilters({
  filter,
  locale,
  groups,
}: {
  filter: CourseFilter
  locale: Locale
  groups: { [K in FilterKey]: Option<K>[] }
}) {
  const t = await getTranslations('Courses.list.filters')
  const rows = (Object.keys(groups) as FilterKey[]).filter((key) => groups[key].length > 1)

  return (
    <nav aria-label={t('label')} className="flex flex-col gap-5">
      {rows.map((key) => {
        const options: { value: string | undefined; label: string }[] = [
          { value: undefined, label: t('all') },
          ...groups[key],
        ]
        return (
          <div key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span id={`filter-${key}`} className="min-w-[6.5em] font-medium">
              {t(key)}
            </span>
            <ul aria-labelledby={`filter-${key}`} className="flex flex-wrap gap-2">
              {options.map((option) => {
                const current = filter[key] === option.value
                const next = withFilter(filter, key, option.value as never)
                return (
                  <li key={option.value ?? 'all'}>
                    <Link
                      href={{ pathname: '/courses', query: courseFilterQuery(next, locale) }}
                      rel="nofollow"
                      aria-current={current ? 'true' : undefined}
                      className={cn(
                        'flex min-h-11 items-center rounded-pill border-[1.5px] px-5 transition-colors duration-(--dur-1)',
                        current
                          ? 'border-green bg-green text-paper'
                          : 'border-line text-green hover:border-green',
                      )}
                    >
                      {option.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}
