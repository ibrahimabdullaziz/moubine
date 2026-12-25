import { getLocale, getTranslations } from 'next-intl/server'

import { switcherLinks, type LocalizedPage } from '@/i18n/alternates'
import { isLocale, LOCALES } from '@/i18n/locales'

import { LocaleSuggestionBar, type SuggestionTexts } from './LocaleSuggestionBar'

/** Server side of the suggestion bar: the links for this page and the bar's text in each language. */
export async function LocaleSuggestion({
  page,
  raised = false,
}: {
  page: LocalizedPage
  raised?: boolean
}) {
  const current = await getLocale()
  if (!isLocale(current)) return null

  const entries = await Promise.all(
    LOCALES.map(async (locale) => {
      const t = await getTranslations({ locale, namespace: 'Locale.suggestion' })
      return [
        locale,
        { message: t('message'), action: t('action'), dismiss: t('dismiss') },
      ] as const
    }),
  )

  return (
    <LocaleSuggestionBar
      current={current}
      links={switcherLinks(page)}
      texts={Object.fromEntries(entries) as SuggestionTexts}
      raised={raised}
    />
  )
}
