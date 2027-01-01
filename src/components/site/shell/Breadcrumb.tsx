import type { ComponentProps } from 'react'
import { getLocale, getTranslations } from 'next-intl/server'

import { cn } from '@/components/ui/cn'
import { JsonLd } from '@/components/site/seo/JsonLd'
import { breadcrumbList } from '@/domain/content/schema'
import { env } from '@/env'
import { getPathname, Link } from '@/i18n/navigation'
import { isLocale } from '@/i18n/locales'

export type Crumb = {
  label: string
  /** Leave it out for the current page, the last crumb. */
  href?: ComponentProps<typeof Link>['href']
}

/**
 * "Accueil / Cours / Coran / Lire depuis zéro", above the title of every inner page, as on the
 * course screen. Home comes first by itself; pass the crumbs after it, the current page last.
 * The matching BreadcrumbList (plan 29) is made from the same crumbs; the current page has no address.
 */
export async function Breadcrumb({
  items,
  tone = 'light',
  className,
}: {
  items: readonly Crumb[]
  tone?: 'light' | 'dark'
  className?: string
}) {
  const t = await getTranslations('Shell.breadcrumb')
  const crumbs: Crumb[] = [{ label: t('home'), href: '/' }, ...items]
  const locale = await getLocale()
  const list = isLocale(locale)
    ? breadcrumbList(
        crumbs.map((crumb, index) => ({
          name: crumb.label,
          url:
            crumb.href && index < crumbs.length - 1
              ? env.NEXT_PUBLIC_SITE_URL +
                getPathname({
                  href: crumb.href as Parameters<typeof getPathname>[0]['href'],
                  locale,
                })
              : undefined,
        })),
      )
    : null

  return (
    <>
      {list && <JsonLd data={list} />}
      <nav
        aria-label={t('label')}
        className={cn(
          'text-base',
          tone === 'dark' ? 'text-muted-on-dark' : 'text-muted',
          className,
        )}
      >
        <ol className="flex flex-wrap gap-x-2.5 gap-y-1">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1
            return (
              <li key={index} className="flex gap-x-2.5">
                {crumb.href && !last ? (
                  <Link href={crumb.href} className="underline underline-offset-4">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current={last ? 'page' : undefined}>{crumb.label}</span>
                )}
                {!last && <span aria-hidden>/</span>}
              </li>
            )
          })}
        </ol>
      </nav>
    </>
  )
}
