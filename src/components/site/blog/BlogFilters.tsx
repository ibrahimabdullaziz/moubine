import { getTranslations } from 'next-intl/server'

import { cn } from '@/components/ui/cn'
import { POST_CATEGORIES } from '@/collections/options'
import { blogQuery, type PostCategory } from '@/domain/content/blog'
import type { Locale } from '@/i18n/locales'
import { Link } from '@/i18n/navigation'

/**
 * The topics as links (`/blog?categorie=methode`), like the course filters: plain addresses that
 * work without JavaScript, `nofollow`, and the list's canonical stays the whole blog.
 */
export async function BlogFilters({
  current,
  locale,
}: {
  current: PostCategory | undefined
  locale: Locale
}) {
  const t = await getTranslations('Blog')
  const options: { value: PostCategory | undefined; label: string }[] = [
    { value: undefined, label: t('filter.all') },
    ...POST_CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) })),
  ]
  return (
    <nav aria-label={t('filter.label')}>
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => (
          <li key={option.value ?? 'all'}>
            <Link
              href={{ pathname: '/blog', query: blogQuery({ category: option.value }, locale) }}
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
