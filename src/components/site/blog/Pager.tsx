import { getTranslations } from 'next-intl/server'

import { blogQuery, type PostCategory } from '@/domain/content/blog'
import type { Locale } from '@/i18n/locales'
import { Link } from '@/i18n/navigation'

/**
 * "Page précédente / Page 2 sur 5 / Page suivante" as real links, not an endless scroll: each
 * page of the list has its own address that a search engine can follow.
 */
export async function Pager({
  page,
  total,
  category,
  locale,
}: {
  page: number
  total: number
  category: PostCategory | undefined
  locale: Locale
}) {
  if (total <= 1) return null
  const t = await getTranslations('Blog.pager')
  const href = (target: number) => ({
    pathname: '/blog' as const,
    query: blogQuery({ category, page: target }, locale),
  })
  return (
    <nav
      aria-label={t('label')}
      className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"
    >
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev nofollow">
          {t('prev')}
        </Link>
      ) : (
        <span />
      )}
      <p className="text-muted">{t('current', { page, total })}</p>
      {page < total ? (
        <Link href={href(page + 1)} rel="next">
          {t('next')}
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}
