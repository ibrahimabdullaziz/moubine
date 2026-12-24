import { getLocale, getTranslations } from 'next-intl/server'

import { switcherLinks, type LocalizedPage } from '@/i18n/alternates'
import { directionOf, LOCALES } from '@/i18n/locales'

/**
 * Links to the same page in the other languages, or to the closest page above it when it is not
 * translated. Plain links rendered on the server: no JavaScript, and crawlers can follow them.
 * Each name is written in its own language, with its own `lang` and direction.
 */
export async function LocaleSwitcher({
  page,
  className,
}: {
  page: LocalizedPage
  className?: string
}) {
  const t = await getTranslations('Locale')
  const current = await getLocale()
  const links = switcherLinks(page)

  return (
    <nav aria-label={t('switcherLabel')} className={className}>
      <ul className="flex gap-4">
        {LOCALES.filter((locale) => locale !== current).map((locale) => (
          <li key={locale}>
            <a
              href={links[locale]}
              hrefLang={locale}
              lang={locale}
              dir={directionOf(locale)}
              className="inline-flex min-h-11 items-center"
            >
              {t(`names.${locale}`)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
